import https from 'https';

const CLIENT_IDS = [
    'JlK727O9O0q8wT7uR04yO9wJt0P4eU6Y',
    '1Gbi6DBGBMULQH8MuhNvI1HzL9AiX2Pa',
    'iZIs9mchVcX5reNrY9VInrA6F9oD2D1z',
    '79m2u18U89v02Yn618Y9u16189v02Yn6'
];
let currentClientIdIndex = 0;

export function getClientId() {
    return CLIENT_IDS[currentClientIdIndex];
}

export function rotateClientId() {
    currentClientIdIndex = (currentClientIdIndex + 1) % CLIENT_IDS.length;
    console.log(`[SoundCloud] Rotating to client_id index ${currentClientIdIndex}`);
}

const agent = new https.Agent({
    keepAlive: true,
    keepAliveMsecs: 10000,
    maxSockets: 8,
    maxFreeSockets: 3,
    scheduling: 'fifo',
});

const circuit = {
    failures: 0,
    threshold: 5,
    state: 'CLOSED',
    lastFailTime: 0,
    resetTimeout: 30000,
    recordFailure(err?: any) {
        this.failures++;
        this.lastFailTime = Date.now();
        if (this.failures >= this.threshold) {
            this.state = 'OPEN';
            console.warn(`[Circuit] OPEN. Last error:`, err);
        }
    },
    recordSuccess() {
        this.failures = 0;
        if (this.state !== 'CLOSED') {
            this.state = 'CLOSED';
            console.log('[Circuit] CLOSED');
        }
    },
    canRequest() {
        if (this.state === 'CLOSED') return true;
        if (this.state === 'OPEN' && Date.now() - this.lastFailTime > this.resetTimeout) {
            this.state = 'HALF';
            console.log('[Circuit] HALF-OPEN');
            return true;
        }
        return false;
    }
};

const queue = {
    pending: 0,
    maxConcurrent: 6,
    waiting: [] as (() => void)[],
    async acquire() {
        if (this.pending < this.maxConcurrent) { this.pending++; return; }
        await new Promise<void>(r => this.waiting.push(r));
        this.pending++;
    },
    release() {
        this.pending--;
        if (this.waiting.length > 0 && this.pending < this.maxConcurrent) {
            const next = this.waiting.shift();
            if (next) next();
        }
    }
};

const RETRYABLE = new Set(['ECONNRESET','ETIMEDOUT','ENOTFOUND','ECONNREFUSED','EPIPE','UND_ERR_SOCKET','UND_ERR_HEADERS_TIMEOUT']);

function rawRequest(targetUrl: string, timeoutMs = 12000): Promise<any> {
    return new Promise((resolve, reject) => {
        const req = https.get(targetUrl, {
            agent,
            timeout: timeoutMs,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json',
                'Accept-Encoding': 'identity',
                'Connection': 'keep-alive',
            }
        }, (res) => {
            if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                res.resume();
                if (timeoutMs > 0) return rawRequest(res.headers.location, timeoutMs - 1000).then(resolve).catch(reject);
                return reject(new Error('Redirect too long'));
            }
            if (res.statusCode === 401) {
                res.resume();
                return reject({ code: 'UNAUTHORIZED', retryable: false });
            }
            if (res.statusCode === 429) { res.resume(); return reject({ code: 'RATE_LIMITED', retryable: true }); }
            if (res.statusCode && res.statusCode >= 500) { res.resume(); return reject({ code: `HTTP_${res.statusCode}`, retryable: true }); }

            let data = '';
            res.setEncoding('utf8');
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (!data) return reject({ code: 'EMPTY', retryable: true });
                try { 
                    const parsed = JSON.parse(data);
                    resolve(parsed); 
                } catch { 
                    reject({ code: 'JSON_PARSE', retryable: false, data: data.substring(0, 100) }); 
                }
            });
            res.on('error', (e) => reject({ code: (e as any).code, retryable: true }));
        });
        req.on('error', (e: any) => reject({ code: e.code || 'UNKNOWN', message: e.message, retryable: RETRYABLE.has(e.code) || e.message?.includes('hang up') }));
        req.on('timeout', () => { req.destroy(); reject({ code: 'TIMEOUT', retryable: true }); });
    });
}

export async function callAPI(url: string) {
    if (!circuit.canRequest()) {
        console.warn("[SoundCloud] Circuit breaker is open, skipping request");
        return null;
    }
    await queue.acquire();

    for (let attempt = 0; attempt <= 3; attempt++) {
        const fullUrl = url + (url.includes('?') ? '&' : '?') + 'client_id=' + getClientId();
        try {
            if (attempt > 0) {
                await new Promise(r => setTimeout(r, 1000 * attempt));
            }
            const result = await rawRequest(fullUrl);
            circuit.recordSuccess();
            queue.release();
            return result;
        } catch (err: any) {
            console.error(`[SoundCloud] Attempt ${attempt} failed with client_id ${getClientId()}:`, err.code || err.message || err);
            
            if (err.code === 'UNAUTHORIZED') {
                rotateClientId();
            }
            
            if (!err.retryable && err.code !== 'UNAUTHORIZED') break;
        }
    }

    circuit.recordFailure();
    queue.release();
    return null;
}

export function getArtwork(track: any) {
    if (track.artwork_url) {
        return {
            primary: track.artwork_url.replace('-large.', '-t500x500.'),
            fallback: track.artwork_url.replace('-large.', '-t300x300.'),
            original: track.artwork_url,
        };
    }
    if (track.user?.avatar_url) {
        return {
            primary: track.user.avatar_url.replace('-large.', '-t500x500.'),
            fallback: track.user.avatar_url.replace('-large.', '-t300x300.'),
            original: track.user.avatar_url,
        };
    }
    return { primary: '', fallback: '', original: '' };
}
