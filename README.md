# CINAS: Criminal Intelligence Network Analysis System

A browser-based **prototype** that reads case documents, extracts names and
other details, and shows how they are linked.

## Features
- Reads PDF, text, CSV and image files (English OCR for scans)
- Finds names using rules and a BERT model, plus phones, vehicles,
  bank accounts, companies and addresses
- Lets the user correct and merge entries
- Draws a network graph and ranks persons by their links
- Keeps a local SHA-256 hash-chained activity log

## Built with
HTML, CSS, JavaScript, PDF.js, Tesseract.js, Transformers.js, D3.js

## Run
    python3 -m http.server 8080
Open http://localhost:8080 (internet needed to load libraries and models).

## Limitations
- Extraction can miss or mistake details, so check every result
- Links and rankings are leads, not evidence of guilt
- Case data is lost on reload; there are no logins or database
- The activity log is not a court certificate
- Not ready for real investigations
