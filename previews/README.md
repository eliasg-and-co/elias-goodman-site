# previews

Short demo clips for the built tab, one per item. "preview" under an item
opens a bezel and requests the file then, not before. A missing file leaves
the bezel with "demo coming" in it.

    doux-live.mp4    -> phone bezel  (9:19.5)   doux | live, Ableton with the device running
    follow.mp4       -> reel bezel   (9:16)     follow's own video export, shown whole
    doux-field.mp4   -> phone bezel  (9:19.5)   phone screen recording
    world-cup.mp4    -> screen bezel            browser, during a match
    nba.mp4          -> screen bezel            terminal + Ableton
    scout.mp4        -> screen bezel            the desktop app
    gait-map.mp4     -> reel bezel   (9:16)     gait's own export, the tile map
    gait-sky.mp4     -> reel bezel   (9:16)     gait's own export, misting sideways

H.264 mp4, 10-30s, under ~8MB each so the overlay opens fast. Sound is
fine: clips start muted; the "sound off/on" button under each bezel unmutes
(and pauses the site's own instrument so they don't overlap).
Clips are cropped to fill the bezel, so keep the action away from the
edges. Mapping lives on each .built-item's data-preview and data-frame
attributes in index.html.
