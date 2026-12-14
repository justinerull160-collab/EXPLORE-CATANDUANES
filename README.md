# EXPLORE CATANDUANES

Website (HTML/CSS/JavaScript) + a Java server that the JavaScript talks to.

## Run with Java (recommended)
    java server/Server.java            # needs Java 17+; opens http://localhost:8080
    java server/Server.java 8080 --lan # also reachable from phones on the same Wi-Fi

The page detects the server automatically (a green "Connected to the Java server" line on the cover).
JavaScript -> Java calls: `api/spots`, `api/photos`, `api/weather`, `api/bookings` (see comments in server/Server.java).

## Run without Java
Upload index.html, style.css, script.js, sw.js, manifest.webmanifest, icons/ and photos/ to any static host.
Everything still works (data is inside script.js, weather is fetched directly, photos come from photos/manifest.json).
If the page is hosted somewhere else than the Java server, add before script.js:
    <script>window.EC_API = 'https://your-java-server.example.com';</script>

## Adding spot pictures
    python3 tools/build_photos.py  path/to/pictures-or-zip.zip   (add --dry-run to preview)
Matches folder/file names to spot names, resizes to phone size, writes photos/<spot-id>/1.jpg... and photos/manifest.json,
and tells you which spots still have fewer than 3 pictures.

## Editing spots
Spot data lives in data/spots.json (used by Java) and in script.js (fallback). Keep them the same.
