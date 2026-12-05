import { handleUpload } from "@vercel/blob/client";
import { validToken } from "./_lib.js";

// Gives the admin's browser permission to upload a file straight to Vercel Blob
export default async function handler(req, res) {
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!validToken(clientPayload)) throw new Error("Admin login needed");
        return {
          allowedContentTypes: [
            "application/java-archive", "application/x-java-archive", "application/zip",
            "application/octet-stream", "image/png", "image/jpeg", "image/webp", "image/gif",
          ],
          maximumSizeInBytes: 100 * 1024 * 1024,
          addRandomSuffix: false, // keep the real file name for downloads
        };
      },
      onUploadCompleted: async () => {},
    });
    res.status(200).json(json);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
