# Norway Hiking Plans

A self-contained, static hiking-plan map. No build step or dependencies are required.

## Publish with GitHub Pages

1. Commit and push the files to the `main` branch:

   ```sh
   git add index.html norway-hiking-map.html README.md
   git commit -m "Set up Norway hiking map for GitHub Pages"
   git push -u origin main
   ```

2. On GitHub, open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Set the branch to **main**, choose **/(root)**, and click **Save**.
5. Once deployment finishes, open the URL shown in the Pages settings. The root page forwards to `norway-hiking-map.html`.

The map is also available directly at `/norway-hiking-map.html`. Changes published to `main` will redeploy automatically.