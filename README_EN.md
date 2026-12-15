# Seiya Yamachika’s personal website

[Visit the site](https://yamachikaseiya.com/en/) · [日本語のREADME](README.md)

This repository contains the source for Seiya Yamachika’s research portfolio, interactive demos, blog, and diary.

## Explore the site

- [Research](https://yamachikaseiya.com/en/research/) — VR and HCI research, conference presentations, and slides
- [Projects](https://yamachikaseiya.com/en/project/) — project descriptions and interactive demos
- [Blog](https://yamachikaseiya.com/blog/) and [diary](https://yamachikaseiya.com/diary/) — Japanese only
- [Contact](https://yamachikaseiya.com/en/contact/)

[4D Viewer](https://yamachikaseiya.com/en/project/cube/) explores how to display a four-dimensional Rubik’s Cube in three dimensions. The viewer is in development. Try the [3D → 2D prototypes](https://yamachikaseiya.com/en/project/cube/3d-2d/) to compare a cube’s projection with its unfolded net.

## Run locally

Use Node.js 24 or later.

```sh
git clone https://github.com/AoneSenbongi/Website.git
cd Website
npm ci
npm run dev
```

Open the [preview page](http://127.0.0.1:4196/__preview/) printed in the terminal. The preview stores notification emails in a local inbox without sending them.

- `npm test` runs the tests.
- `npm run check:worker` builds the site and checks the generated Worker’s syntax.

## Update the site

Use the admin panel to publish blog and diary entries. See the [publishing guide](docs/PUBLISHING.md) (Japanese).

| What to change | Where to edit |
| --- | --- |
| Homepage and news | [index.html](index.html) |
| Research, projects, and contact pages | [research/](research/), [project/](project/), [contact/](contact/) |
| English pages | [en/](en/) |
| Shared styles, scripts, and images | [css/](css/), [js/](js/), [images/](images/) |
| Blog and diary layout and interactions | [worker/pages.mjs](worker/pages.mjs), [blog-ui/](blog-ui/) |
| Posts, comments, and database schema | [worker/](worker/), [migrations/](migrations/) |

Research pages and demos are static files. A Worker on Cloudflare Pages handles the blog and diary. D1 stores posts and comments, and R2 stores photos. See the [blog architecture and features](docs/BLOG_DYNAMIC.md) (Japanese).

## License

The [MIT License](LICENSE) covers the source code. Unless otherwise stated, text, images, research materials, and other non-code content are excluded.
