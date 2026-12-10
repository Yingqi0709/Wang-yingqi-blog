import { headers } from "next/headers";
import { isLocalAlbumHost } from "../../lib/albumAccess";
import { getAlbums } from "../../lib/albumStore";
import { siteConfig } from "../../siteConfig";
import PhotoWallClient from "./PhotoWallClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "照片墙 | " + siteConfig.title,
};

export default async function PhotoWallPage() {
  const [albums, requestHeaders] = await Promise.all([getAlbums(), headers()]);
  return <PhotoWallClient initialAlbums={albums} canUpload={isLocalAlbumHost(requestHeaders.get("host"))} />;
}
