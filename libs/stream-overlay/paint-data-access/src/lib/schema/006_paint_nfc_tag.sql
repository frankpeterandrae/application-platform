/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */
CREATE TABLE IF NOT EXISTS paint_nfc_tag (
	uid TEXT PRIMARY KEY NOT NULL CHECK (
		length (uid) IN (8, 14, 20)
		AND uid NOT GLOB '*[^0-9A-F]*'
	),
	paint_id TEXT NOT NULL,
	FOREIGN KEY (paint_id) REFERENCES paint (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_paint_nfc_tag_paint_id ON paint_nfc_tag (paint_id);
