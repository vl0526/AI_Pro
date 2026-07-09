import { NextRequest, NextResponse } from "next/server";
import { callAPI, getArtwork } from "../../../lib/soundcloud";

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const q = searchParams.get('q') || 'montagem';
    
    const data = await callAPI(`https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(q)}&limit=50`);

    if (!data?.collection) {
        console.warn("[Search API] No collection found in SoundCloud response:", data);
        return NextResponse.json([]);
    }

    const tracks = data.collection
        .filter((t: any) => t?.media?.transcodings)
        .map((t: any) => {
            const transcodings = t.media.transcodings;
            // Prefer progressive, fallback to whatever is available
            const prog = transcodings.find((tr: any) => tr?.format?.protocol === 'progressive')?.url;
            const hls = transcodings.find((tr: any) => tr?.format?.protocol === 'hls')?.url;
            
            const streamUrl = prog || hls;
            if (!streamUrl) return null;

            const art = getArtwork(t);
            return {
                title: t.title || 'Unknown',
                duration: t.duration ? `${Math.floor(t.duration / 60000)}:${String(Math.floor((t.duration % 60000) / 1000)).padStart(2, '0')}` : '0:00',
                art: art.primary,
                artFb: art.fallback,
                artOrig: art.original,
                stream: streamUrl,
            };
        })
        .filter(Boolean)
        .slice(0, 30);

    if (tracks.length === 0) {
        console.warn("[Search API] Collection found but all tracks filtered out. Collection size:", data.collection.length);
    }

    return NextResponse.json(tracks);
}
