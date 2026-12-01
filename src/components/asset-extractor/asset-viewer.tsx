import { useEffect, useState, useRef } from "react";
import styled from "styled-components";

import { Card, CardRow } from "./page";
import Modal from "../modal";

import getBundle from "../../ts/asset-extractor/getBundle";
import openBundle from "../../ts/asset-extractor/openBundle";
import type { ImageType } from "../../ts/asset-extractor/imageType";

export interface AssetViewerPrefs {
    assetVersion: string;
    assetName: string;
    setLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function AssetViewer({ assetVersion, assetName, setLoading }: AssetViewerPrefs) {
    const [imageList, setImageList] = useState<ImageType[]>([]);
    const [selectedImage, setSelectedImage] = useState<ImageType | null>(null);
    const assetViewerRef = useRef<HTMLDivElement>(null);
    const lastLoadedAsset = useRef<string | null>(null);

    useEffect(() => {
        const currentAsset = `${assetVersion}_${assetName}`;
        if (lastLoadedAsset.current === currentAsset) return;
        lastLoadedAsset.current = currentAsset;

        async function loadImages() {
            setLoading(true);
            setImageList([]);
            setSelectedImage(null);

            try {
                const start = performance.now();

                const bundle = await getBundle(assetVersion, assetName);
                const images = await openBundle(bundle, assetName);
                setImageList(images);
                setLoading(false);

                const elapsed = performance.now() - start;
                console.log(`Took ${(elapsed / 1000).toFixed(2)}s to extract a bundle`);

                requestAnimationFrame(() => {
                    assetViewerRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                    });
                });
            } catch (err) {
                console.error("Failed to load asset bundle:", err);
            }
        }

        loadImages();
    }, [assetVersion, assetName, setLoading]);

    return (
        <>
            <Card ref={assetViewerRef}>
                <CardRow>
                    {imageList.length > 0 ? (
                        <ImageGrid>
                            {imageList.map((item, key) => (
                                <ThumbButton key={`${item.name}_${key}`} onClick={() => setSelectedImage(item)}>
                                    <ThumbImg src={item.data} />
                                    <ThumbLabel>{item.name}</ThumbLabel>
                                </ThumbButton>
                            ))}
                        </ImageGrid>
                    ) : (
                        <p style={{ color: "var(--text-dark)" }}>No texture assets in that bundle... try another</p>
                    )}
                </CardRow>
            </Card>

            {selectedImage && (
                <Modal onClose={() => setSelectedImage(null)}>
                    <FullImage src={selectedImage.data} />
                    <p style={{ color: "var(--text-dark)", textAlign: "center" }}>{selectedImage.name}</p>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                        <a
                            href={selectedImage.data}
                            download={`${selectedImage.name}.png`}
                            className="common-button"
                            style={{ textDecoration: "none" }}
                        >
                            Download PNG
                        </a>
                    </div>
                </Modal>
            )}
        </>
    );
}

const ImageGrid = styled.div`
    width: 100%;

    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
`;

const ThumbButton = styled.button`
    width: 120px;

    border: none;
    background: transparent;
    padding: 0;

    cursor: pointer;

    display: flex;
    flex-direction: column;
    align-items: center;
`;

const ThumbImg = styled.img`
    width: 100%;
    height: 100px;
    object-fit: cover;

    border-radius: 6px;
    border: 1px solid var(--border-dark);

    transition: transform 0.15s ease;
`;

const ThumbLabel = styled.div`
    font-size: 12px;
    color: var(--text-dark);
    text-align: center;

    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const FullImage = styled.img`
    max-width: 100%;
    max-height: 80dvh;
    display: block;
    margin: 0 auto;
    object-fit: contain;
`;
