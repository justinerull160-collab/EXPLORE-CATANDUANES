Put tourist-spot pictures here.

Easiest: run   python3 tools/build_photos.py  <folder-or-zip-with-your-pictures>
It matches each picture to a spot by folder/file name, shrinks it for phones and fills this folder:
    photos/puraran-beach/1.jpg, 2.jpg, 3.jpg ...      photos/manifest.json
Spots with 3 or more pictures get a swipeable gallery.
