# Profile cards

Edit `config.json` to change the profile, timeline, stack, projects, and links. Set a missing URL to a real HTTPS address or a `mailto:` address to enable its button. The supplied portrait is `portrait.jpg`. Replace that file to change the portrait.

From the repository root, run

```sh
npm ci
npm run fetch
npm run render
npm run check
npm run preview
```

The preview is available at http://127.0.0.1:4173. Set `PORT` to change its port.

To fetch real statistics locally, set `GITHUB_TOKEN` in your environment before running the fetch command. Without a token, the fetcher exits successfully and retains any existing data. If no data exists, the renderer uses labeled sample statistics. The calendar and contribution counts cover the last 365 days. Stars, repositories and language bytes cover owned public non-fork repositories.

The workflow uses the built-in GitHub token and commits changed generated files. Enable read and write workflow permissions if your repository settings restrict the provided `contents: write` permission. The generated SVGs embed their own font subsets and support reduced motion.
