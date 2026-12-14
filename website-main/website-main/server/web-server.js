const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const port = Number(process.argv[2]) || 8080;

const mime = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".gif": "image/gif",
    ".svg": "image/svg+xml"
};

function send(res, status, type, body) {
    res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-cache",
        "Access-Control-Allow-Origin": "*"
    });
    res.end(body);
}

http.createServer((req, res) => {
    const requestPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);

    if (requestPath === "/api/health") {
        send(res, 200, "application/json; charset=utf-8",
            JSON.stringify({ ok: true, server: "Explore Catanduanes (Node)" }));
        return;
    }

    if (requestPath === "/api/spots") {
        fs.readFile(path.join(root, "data", "spots.json"), (error, body) => {
            if (error) {
                send(res, 404, "application/json; charset=utf-8", JSON.stringify({ error: "spots not found" }));
                return;
            }
            send(res, 200, "application/json; charset=utf-8", body);
        });
        return;
    }

    if (requestPath === "/api/photos") {
        const photosRoot = path.join(root, "photos");
        const result = {};
        if (fs.existsSync(photosRoot)) {
            for (const spotId of fs.readdirSync(photosRoot, { withFileTypes: true })
                .filter(entry => entry.isDirectory())
                .map(entry => entry.name)) {
                const spotDir = path.join(photosRoot, spotId);
                const files = fs.readdirSync(spotDir)
                    .filter(name => /\.(jpg|jpeg|png|webp|avif|gif)$/i.test(name))
                    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
                    .map(name => `photos/${spotId}/${name}`);
                if (files.length) result[spotId] = files;
            }
        }
        send(res, 200, "application/json; charset=utf-8", JSON.stringify(result));
        return;
    }

    if (requestPath === "/api/bookings" && req.method === "POST") {
        let raw = "";
        req.setEncoding("utf8");
        req.on("data", chunk => {
            raw += chunk;
            if (raw.length > 4096) req.destroy();
        });
        req.on("end", () => {
            try {
                const booking = JSON.parse(raw);
                const record = {
                    ...booking,
                    savedAt: new Date().toISOString()
                };
                fs.appendFile(
                    path.join(root, "data", "bookings.jsonl"),
                    JSON.stringify(record) + "\n",
                    error => {
                        if (error) {
                            send(res, 500, "application/json; charset=utf-8",
                                JSON.stringify({ error: "could not save booking" }));
                            return;
                        }
                        send(res, 200, "application/json; charset=utf-8",
                            JSON.stringify({ ok: true, ref: booking.ref }));
                    }
                );
            } catch {
                send(res, 400, "application/json; charset=utf-8",
                    JSON.stringify({ error: "invalid JSON" }));
            }
        });
        return;
    }

    if (requestPath === "/api/weather") {
        const url = new URL(req.url, "http://localhost");
        const lat = url.searchParams.get("lat");
        const lng = url.searchParams.get("lng");
        if (!lat || !lng) {
            send(res, 400, "application/json; charset=utf-8",
                JSON.stringify({ error: "lat and lng are required" }));
            return;
        }
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`;
        fetch(weatherUrl)
            .then(response => response.ok ? response.json() : Promise.reject(new Error("weather unavailable")))
            .then(weather => {
                const current = weather.current || {};
                send(res, 200, "application/json; charset=utf-8", JSON.stringify({
                    temp: current.temperature_2m,
                    feels: current.apparent_temperature,
                    humidity: current.relative_humidity_2m,
                    wind: current.wind_speed_10m,
                    code: current.weather_code,
                    isDay: current.is_day === 1,
                    place: ""
                }));
            })
            .catch(error => {
                send(res, 502, "application/json; charset=utf-8",
                    JSON.stringify({ error: error.message }));
            });
        return;
    }

    const relativePath = requestPath === "/" ? "index.html" : requestPath.replace(/^\/+/, "");
    const filePath = path.resolve(root, relativePath);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        send(res, 403, "text/plain; charset=utf-8", "Forbidden");
        return;
    }

    fs.readFile(filePath, (error, body) => {
        if (error) {
            send(res, 404, "text/plain; charset=utf-8", "Not found");
            return;
        }
        send(res, 200, mime[path.extname(filePath).toLowerCase()] || "application/octet-stream", body);
    });
}).on("error", error => {
    if (error.code === "EADDRINUSE") {
        console.log(`Explore Catanduanes is already running: http://localhost:${port}`);
        process.exit(0);
        return;
    }
    console.error(error);
    process.exit(1);
}).listen(port, "127.0.0.1", () => {
    console.log(`Explore Catanduanes is running: http://localhost:${port}`);
});
