import type { ImageType } from "./imageType";

//@ts-ignore
import { AssetsManagerWeb, Texture2D } from "@cobbfan9/asset-studio-web";

export default async function openBundle(bundle: ArrayBuffer, name: string): Promise<ImageType[]> {
    const assetsManager = new AssetsManagerWeb();

    try {
        await assetsManager.LoadFile(bundle, name);

        let resp: ImageType[] = [];

        for (const obj of assetsManager.unityObjs.values()) {
            if (obj.classID === 28) {
                const texture = obj as Texture2D;


                const img = await texture.Export()
                if (img === null) continue;

                resp.push({
                    data: img,
                    name: await texture.GetName()
                })

                console.log("Exported image");
            }
        }

        return resp;
    } finally {
        assetsManager.Dispose();
        console.log("Disposed assetsManager");
    }
}