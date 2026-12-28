# Happy 25th, Egi

Plain HTML, CSS and JavaScript. No build step.

## 1. Add photos (18)

| Folder | Files |
|---|---|
| `assets/photos/junior-high/` | `1.jpg` `2.jpg` `3.jpg` `4.jpg` |
| `assets/photos/senior-high/` | `1.jpg` `2.jpg` `3.jpg` `4.jpg` |
| `assets/photos/college/` | `1.jpg` `2.jpg` `3.jpg` `4.jpg` `5.jpg` |
| `assets/photos/after-grad/` | `1.jpg` `2.jpg` `3.jpg` `4.jpg` `5.jpg` |

- Names are case-sensitive on GitHub Pages: `1.jpg` works, `1.JPG` and `1.jpeg` do not.
- iPhone HEIC photos must be exported as JPG (renaming is not enough).
- Resize to about 1600 px on the long side so they load quickly on a phone.
- A missing photo shows a placeholder frame with the path it expects.

## 2. Add music

Put `stage1.mp3` to `stage5.mp3` in `assets/audio/`. Music starts on her first tap; the speaker button in the top corner mutes it.
Only upload recordings you are allowed to share: a public repository publishes the files.

## 3. Name and captions

Open `data/content.js`. `yourName` (the `[YOUR NAME]` slot) is set to `sindyy`.
Headings and button labels are under `ui`. Each photo has a `caption: ""` you can fill in. Keep the quotes and commas.

## 4. Publish on GitHub Pages

1. Sign in at github.com and choose **New repository**. Pick a name that is hard to guess and make it **Public**.
2. On the new repository page choose **uploading an existing file**, then drag in everything *inside* this folder
   (`index.html` must be at the top level). Commit.
3. Go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After a few minutes the address appears on that page: `https://USERNAME.github.io/REPOSITORY/`.
5. Open it on your phone, go through all five stages, then send her the link.

## Privacy

The page asks search engines not to list it (`noindex`). This is a request, not a lock:
anyone with the link can open the site, and anyone who finds the public repository can read the letters and see the photos.
