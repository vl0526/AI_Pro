import { NextRequest, NextResponse } from "next/server";
import { callAPI } from "../../../lib/soundcloud";

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const streamUrl = searchParams.get('url');

    if (!streamUrl) {
        return NextResponse.json({ url: null });
    }

    const data = await callAPI(streamUrl);
    return NextResponse.json({ url: data?.url || null });
}
