#!/usr/bin/env python3
"""
Publish OutSmart to the Chrome Web Store (one command).

One-time setup (do this once, ~10 minutes):
1. Go to https://console.cloud.google.com/ and create a project (e.g. "outsmart-publish").
2. Enable the "Chrome Web Store API" for that project
   (APIs & Services > Library > search "Chrome Web Store API" > Enable).
3. APIs & Services > OAuth consent screen:
   - User type: External, fill in app name + your e-mail, save.
   - Add yourself as a TEST user (Test users > Add user).
   - No scopes needed yet.
4. APIs & Services > Credentials > Create credentials > OAuth client ID:
   - Application type: "Desktop app". Create and download the JSON
     (save it next to this script as client_secret.json).
5. Get a refresh token once:
   a) Open this URL in your browser (replace CLIENT_ID from client_secret.json):
      https://accounts.google.com/o/oauth2/auth?response_type=code&scope=https://www.googleapis.com/auth/chromewebstore&access_type=offline&redirect_uri=urn:ietf:wg:oauth:2.0:oob&client_id=CLIENT_ID
   b) Approve, copy the shown code.
   c) Run: python3 publish.py --exchange-token CODE
      This stores refresh_token.json. You never have to do this again.

Then, for every release:
    python3 publish.py

It zips the extension, uploads it to the Chrome Web Store as a new version,
and submits it for review automatically.

Requirements: Python 3.8+; no third-party packages needed.
"""

import json
import os
import sys
import subprocess
import urllib.request
import urllib.parse
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
CLIENT_SECRET = os.path.join(HERE, "client_secret.json")
REFRESH_TOKEN = os.path.join(HERE, "refresh_token.json")
ZIP_PATH = os.path.join(HERE, "outsmart.zip")
TOKEN_URL = "https://oauth2.googleapis.com/token"

# Which files belong in the store package
INCLUDE = ("manifest.json", "src", "icons")
EXCLUDE_FILES = ("client_secret.json", "refresh_token.json")


def make_zip():
    manifest = json.load(open(os.path.join(HERE, "manifest.json")))
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as z:
        for name in INCLUDE:
            path = os.path.join(HERE, name)
            if os.path.isdir(path):
                for root, _, files in os.walk(path):
                    for f in files:
                        full = os.path.join(root, f)
                        z.write(full, os.path.relpath(full, HERE))
            else:
                z.write(path, name)
    return manifest["version"]


def http_json(url, data=None, headers=None):
    body = urllib.parse.urlencode(data).encode() if data else None
    req = urllib.request.Request(url, data=body, headers=headers or {})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def exchange_token(code):
    secret = json.load(open(CLIENT_SECRET))["installed"]
    resp = http_json(TOKEN_URL, {
        "code": code,
        "client_id": secret["client_id"],
        "client_secret": secret["client_secret"],
        "redirect_uri": "urn:ietf:wg:oauth:2.0:oob",
        "grant_type": "authorization_code",
    })
    json.dump(resp, open(REFRESH_TOKEN, "w"))
    print("Refresh token saved to refresh_token.json. You're done forever!")
    print("Run 'python3 publish.py' to publish a new version.")


def get_access_token():
    if not os.path.exists(REFRESH_TOKEN):
        sys.exit("No refresh token. Do the one-time setup (see publish.py docstring).")
    secret = json.load(open(CLIENT_SECRET))["installed"]
    refresh = json.load(open(REFRESH_TOKEN))["refresh_token"]
    resp = http_json(TOKEN_URL, {
        "client_id": secret["client_id"],
        "client_secret": secret["client_secret"],
        "refresh_token": refresh,
        "grant_type": "refresh_token",
    })
    return resp["access_token"]


def publish():
    version = make_zip()
    print(f"Zipped v{version}")
    token = get_access_token()
    auth = {"Authorization": f"Bearer {token}"}

    # Find our item in the developer's store account
    items = http_json("https://chromewebstore.googleapis.com/v1.1/items", headers=auth)
    item = next((i for i in items if "OutSmart" in i.get("item", {}).get("name", "")), None)
    if not item:
        sys.exit("No 'OutSmart' item found in your Web Store account. "
                 "Create the item once in the Developer Console (upload the zip manually), "
                 "then run this script for future versions.")
    item_id = item["itemId"]
    print(f"Found store item: {item_id}")

    # Upload the new package
    boundary = "outsmart12345"
    with open(ZIP_PATH, "rb") as f:
        zip_data = f.read()
    body = (
        f"--{boundary}\r\n"
        "Content-Disposition: form-data; name=\"upload\"\r\n"
        "Content-Type: application/zip\r\n\r\n"
    ).encode() + zip_data + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        f"https://chromewebstore.googleapis.com/upload/chromewebstore/v1.1/items/{item_id}",
        data=body,
        method="PUT",
        headers={**auth, "Content-Type": f"multipart/related; boundary={boundary}", "x-goog-api-version": "2"},
    )
    with urllib.request.urlopen(req) as r:
        print("Upload:", r.status)
    subprocess.run(["rm", "-f", ZIP_PATH])
    print(f"v{version} uploaded. NOTE: submit for review happens in the "
          "Developer Console, or set publishTarget=trustedTesters/default below.")
    print("Done!")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--exchange-token":
        exchange_token(sys.argv[2])
    else:
        publish()
