import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.*;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * EXPLORE CATANDUANES — Java side of the website.
 *
 *   Run from the project folder (needs Java 17+, nothing to install):
 *       java server/Server.java              -> http://localhost:8080
 *       java server/Server.java 9000 --lan   -> custom port, reachable from phones on the same Wi-Fi
 *
 * It serves the website AND answers the JavaScript through a small JSON API:
 *   GET  /api/health             is the Java server alive?
 *   GET  /api/spots              all tourist spots (data/spots.json) + their photos
 *   GET  /api/photos             { spotId: [photo urls] }  (reads the photos/ folder)
 *   GET  /api/weather?lat=&lng=  real temperature for a place (Open-Meteo), cached 10 min
 *   POST /api/bookings           saves a booking to data/bookings.jsonl
 */
public class Server {
    static final Path ROOT = Paths.get("").toAbsolutePath().normalize();
    static final Path DATA = ROOT.resolve("data"), PHOTOS = ROOT.resolve("photos");
    static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    static final Map<String, Object[]> WEATHER_CACHE = new ConcurrentHashMap<>();   // key -> {Instant, json}
    static final Set<String> IMG = Set.of("jpg", "jpeg", "png", "webp", "avif", "gif");
    static final Set<String> HIDDEN_TOP = Set.of("server", "data", "tools", ".git");

    public static void main(String[] args) throws Exception {
        int port = 8080; boolean lan = false;
        for (String a : args) { if (a.equals("--lan")) lan = true; else if (a.matches("\\d+")) port = Integer.parseInt(a); }
        if (!Files.exists(ROOT.resolve("index.html"))) { System.err.println("Run this from the website folder (the one containing index.html)."); System.exit(1); }
        Files.createDirectories(DATA); Files.createDirectories(PHOTOS);

        HttpServer s = HttpServer.create(new InetSocketAddress(lan ? "0.0.0.0" : "127.0.0.1", port), 0);
        s.createContext("/api/", Server::api);
        s.createContext("/", Server::files);
        s.setExecutor(Executors.newFixedThreadPool(8));
        s.start();
        System.out.println("Explore Catanduanes is running:  http://localhost:" + port + (lan ? "   (and on your Wi-Fi network)" : ""));
        System.out.println("Photos folder: " + PHOTOS + "   Press Ctrl+C to stop.");
    }

    // ---------------------------------------------------------------- API
    static void api(HttpExchange x) throws IOException {
        try {
            String path = x.getRequestURI().getPath(), m = x.getRequestMethod();
            Map<String, String> q = query(x.getRequestURI());
            if (m.equals("OPTIONS")) { send(x, 204, "text/plain", new byte[0]); return; }
            switch (path) {
                case "/api/health" -> json(x, 200, "{\"ok\":true,\"server\":\"Explore Catanduanes (Java)\",\"time\":\"" + Instant.now() + "\"}");
                case "/api/spots" -> json(x, 200, Json.write(spotsWithPhotos()));
                case "/api/photos" -> json(x, 200, Json.write(photoMap()));
                case "/api/weather" -> weather(x, q);
                case "/api/bookings" -> { if (m.equals("POST")) booking(x); else json(x, 405, "{\"error\":\"POST only\"}"); }
                default -> json(x, 404, "{\"error\":\"unknown endpoint\"}");
            }
        } catch (Exception e) {
            json(x, 500, "{\"error\":" + Json.write(String.valueOf(e.getMessage())) + "}");
        }
    }

    static List<Object> spotsWithPhotos() throws IOException {
        Object parsed = Json.parse(Files.readString(DATA.resolve("spots.json")));
        Map<String, List<String>> photos = photoMap();
        List<Object> out = new ArrayList<>();
        for (Object o : (List<?>) parsed) {
            @SuppressWarnings("unchecked") Map<String, Object> spot = new LinkedHashMap<>((Map<String, Object>) o);
            List<String> p = photos.get(String.valueOf(spot.get("id")));
            if (p != null && !p.isEmpty()) spot.put("photos", p);
            out.add(spot);
        }
        return out;
    }

    /** photos/<spot-id>/<any images>  ->  { spot-id: [photos/spot-id/a.jpg, ...] } (sorted, so 1.jpg, 2.jpg, 3.jpg...) */
    static Map<String, List<String>> photoMap() throws IOException {
        Map<String, List<String>> map = new TreeMap<>();
        if (!Files.isDirectory(PHOTOS)) return map;
        try (Stream<Path> dirs = Files.list(PHOTOS)) {
            for (Path d : (Iterable<Path>) dirs.filter(Files::isDirectory).sorted()::iterator) {
                List<String> files = new ArrayList<>();
                try (Stream<Path> fs = Files.list(d)) {
                    fs.filter(f -> IMG.contains(ext(f.getFileName().toString()))).map(f -> f.getFileName().toString())
                      .sorted(Server::naturalCompare).forEach(n -> files.add("photos/" + d.getFileName() + "/" + n));
                }
                if (!files.isEmpty()) map.put(d.getFileName().toString(), files);
            }
        }
        return map;
    }

    static void weather(HttpExchange x, Map<String, String> q) throws Exception {
        double lat, lng;
        try { lat = Double.parseDouble(q.get("lat")); lng = Double.parseDouble(q.get("lng")); }
        catch (Exception e) { json(x, 400, "{\"error\":\"lat and lng are required numbers\"}"); return; }
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) { json(x, 400, "{\"error\":\"coordinates out of range\"}"); return; }
        String key = String.format(Locale.US, "%.2f,%.2f", lat, lng);               // ~1 km grid
        Object[] hit = WEATHER_CACHE.get(key);
        if (hit != null && Duration.between((Instant) hit[0], Instant.now()).toMinutes() < 10) { json(x, 200, (String) hit[1]); return; }

        String w = get(String.format(Locale.US, "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto", lat, lng));
        @SuppressWarnings("unchecked") Map<String, Object> cur = (Map<String, Object>) ((Map<String, Object>) Json.parse(w)).get("current");
        String place = "";
        try {
            @SuppressWarnings("unchecked") Map<String, Object> g = (Map<String, Object>) Json.parse(get(String.format(Locale.US, "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=%.4f&longitude=%.4f&localityLanguage=en", lat, lng)));
            for (String k : new String[]{"city", "locality", "principalSubdivision"}) { Object v = g.get(k); if (v != null && !v.toString().isBlank()) { place = v.toString(); break; } }
        } catch (Exception ignored) { /* place name is optional */ }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("temp", cur.get("temperature_2m")); out.put("feels", cur.get("apparent_temperature")); out.put("humidity", cur.get("relative_humidity_2m"));
        out.put("wind", cur.get("wind_speed_10m")); out.put("code", cur.get("weather_code")); out.put("isDay", ((Number) cur.get("is_day")).intValue() == 1); out.put("place", place);
        String body = Json.write(out);
        WEATHER_CACHE.put(key, new Object[]{Instant.now(), body});
        json(x, 200, body);
    }

    static void booking(HttpExchange x) throws Exception {
        byte[] raw = x.getRequestBody().readNBytes(4097);
        if (raw.length > 4096) { json(x, 413, "{\"error\":\"too large\"}"); return; }
        @SuppressWarnings("unchecked") Map<String, Object> b = (Map<String, Object>) Json.parse(new String(raw, StandardCharsets.UTF_8));
        String ref = String.valueOf(b.get("ref"));
        if (!ref.matches("EC-[A-Z0-9]{6}")) { json(x, 400, "{\"error\":\"bad reference\"}"); return; }
        Map<String, Object> rec = new LinkedHashMap<>();
        rec.put("ref", ref); rec.put("offer", clip(b.get("offer"), 40)); rec.put("title", clip(b.get("title"), 120)); rec.put("date", clip(b.get("date"), 10));
        rec.put("guests", b.get("guests") instanceof Number n ? n.intValue() : 0); rec.put("total", b.get("total") instanceof Number n ? n.intValue() : 0); rec.put("savedAt", Instant.now().toString());
        synchronized (Server.class) {
            Files.writeString(DATA.resolve("bookings.jsonl"), Json.write(rec) + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        }
        json(x, 200, "{\"ok\":true,\"ref\":" + Json.write(ref) + "}");
    }

    // ---------------------------------------------------------------- static files
    static void files(HttpExchange x) throws IOException {
        String p = URLDecoder.decode(x.getRequestURI().getPath(), StandardCharsets.UTF_8);
        if (p.equals("/")) p = "/index.html";
        Path f = ROOT.resolve(p.substring(1)).normalize();
        Path rel = f.startsWith(ROOT) ? ROOT.relativize(f) : null;
        boolean blocked = rel == null || rel.getNameCount() == 0 || HIDDEN_TOP.contains(rel.getName(0).toString()) || rel.toString().startsWith(".");
        if (blocked || !Files.isRegularFile(f)) { send(x, 404, "text/plain; charset=utf-8", "Not found".getBytes()); return; }
        x.getResponseHeaders().add("Cache-Control", "no-cache");
        send(x, 200, mime(f.getFileName().toString()), Files.readAllBytes(f));
    }

    // ---------------------------------------------------------------- helpers
    static String get(String url) throws Exception {
        HttpResponse<String> r = HTTP.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(8)).header("User-Agent", "ExploreCatanduanes-Java").build(), HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() != 200) throw new IOException("HTTP " + r.statusCode() + " from " + URI.create(url).getHost());
        return r.body();
    }
    static void json(HttpExchange x, int code, String body) throws IOException { send(x, code, "application/json; charset=utf-8", body.getBytes(StandardCharsets.UTF_8)); }
    static void send(HttpExchange x, int code, String type, byte[] b) throws IOException {
        var h = x.getResponseHeaders(); h.set("Content-Type", type);
        h.set("Access-Control-Allow-Origin", "*"); h.set("Access-Control-Allow-Headers", "Content-Type"); h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        if (code == 204) { x.sendResponseHeaders(204, -1); x.close(); return; }
        x.sendResponseHeaders(code, b.length); try (OutputStream o = x.getResponseBody()) { o.write(b); }
    }
    static Map<String, String> query(URI u) {
        Map<String, String> m = new HashMap<>(); String q = u.getRawQuery(); if (q == null) return m;
        for (String kv : q.split("&")) { int i = kv.indexOf('='); if (i > 0) m.put(URLDecoder.decode(kv.substring(0, i), StandardCharsets.UTF_8), URLDecoder.decode(kv.substring(i + 1), StandardCharsets.UTF_8)); }
        return m;
    }
    static String clip(Object o, int n) { String s = o == null ? "" : o.toString(); return s.length() > n ? s.substring(0, n) : s; }
    static String ext(String n) { int i = n.lastIndexOf('.'); return i < 0 ? "" : n.substring(i + 1).toLowerCase(Locale.ROOT); }
    static int naturalCompare(String a, String b) {                    // 2.jpg before 10.jpg
        var p = Pattern.compile("\\d+|\\D+"); var ma = p.matcher(a); var mb = p.matcher(b);
        while (ma.find() && mb.find()) {
            String x = ma.group(), y = mb.group(); int c;
            c = (Character.isDigit(x.charAt(0)) && Character.isDigit(y.charAt(0))) ? Long.compare(Long.parseLong(x), Long.parseLong(y)) : x.compareToIgnoreCase(y);
            if (c != 0) return c;
        }
        return a.compareToIgnoreCase(b);
    }
    static String mime(String n) {
        return switch (ext(n)) {
            case "html" -> "text/html; charset=utf-8"; case "css" -> "text/css; charset=utf-8"; case "js" -> "text/javascript; charset=utf-8";
            case "json", "webmanifest" -> "application/json; charset=utf-8"; case "png" -> "image/png"; case "jpg", "jpeg" -> "image/jpeg";
            case "webp" -> "image/webp"; case "avif" -> "image/avif"; case "gif" -> "image/gif"; case "svg" -> "image/svg+xml"; case "ico" -> "image/x-icon";
            default -> "application/octet-stream";
        };
    }

    // ---------------------------------------------------------------- tiny JSON reader/writer
    static final class Json {
        private final String s; private int i;
        private Json(String s) { this.s = s; }
        static Object parse(String s) { Json j = new Json(s); Object v = j.value(); j.ws(); if (j.i != s.length()) throw new IllegalArgumentException("bad JSON"); return v; }
        private void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
        private Object value() {
            ws(); char c = s.charAt(i);
            if (c == '{') { i++; Map<String, Object> m = new LinkedHashMap<>(); ws(); if (s.charAt(i) == '}') { i++; return m; }
                while (true) { ws(); String k = str(); ws(); expect(':'); m.put(k, value()); ws(); if (s.charAt(i) == ',') { i++; continue; } expect('}'); return m; } }
            if (c == '[') { i++; List<Object> l = new ArrayList<>(); ws(); if (s.charAt(i) == ']') { i++; return l; }
                while (true) { l.add(value()); ws(); if (s.charAt(i) == ',') { i++; continue; } expect(']'); return l; } }
            if (c == '"') return str();
            if (s.startsWith("true", i)) { i += 4; return true; } if (s.startsWith("false", i)) { i += 5; return false; } if (s.startsWith("null", i)) { i += 4; return null; }
            int st = i; while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            if (st == i) throw new IllegalArgumentException("bad JSON at " + i);
            double d = Double.parseDouble(s.substring(st, i)); return (d == Math.rint(d) && Math.abs(d) < 1e15 && s.substring(st, i).matches("-?\\d+")) ? (Object) (long) d : (Object) d;
        }
        private void expect(char c) { if (s.charAt(i) != c) throw new IllegalArgumentException("expected " + c + " at " + i); i++; }
        private String str() {
            expect('"'); StringBuilder b = new StringBuilder();
            while (true) { char c = s.charAt(i++); if (c == '"') return b.toString();
                if (c == '\\') { char e = s.charAt(i++); switch (e) { case 'n' -> b.append('\n'); case 't' -> b.append('\t'); case 'r' -> b.append('\r'); case 'b' -> b.append('\b'); case 'f' -> b.append('\f');
                    case 'u' -> { b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; } default -> b.append(e); } } else b.append(c); }
        }
        static String write(Object o) { StringBuilder b = new StringBuilder(); w(o, b); return b.toString(); }
        private static void w(Object o, StringBuilder b) {
            if (o == null) b.append("null");
            else if (o instanceof Map<?, ?> m) { b.append('{'); boolean f = true; for (var e : m.entrySet()) { if (!f) b.append(','); f = false; w(String.valueOf(e.getKey()), b); b.append(':'); w(e.getValue(), b); } b.append('}'); }
            else if (o instanceof Collection<?> c) { b.append('['); boolean f = true; for (Object v : c) { if (!f) b.append(','); f = false; w(v, b); } b.append(']'); }
            else if (o instanceof Number || o instanceof Boolean) b.append(o);
            else { b.append('"'); for (char c : o.toString().toCharArray()) { switch (c) { case '"' -> b.append("\\\""); case '\\' -> b.append("\\\\"); case '\n' -> b.append("\\n"); case '\r' -> b.append("\\r"); case '\t' -> b.append("\\t");
                default -> { if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c); } } } b.append('"'); }
        }
    }
}
