import type { AppProfile } from "../utils/types.js";
import { AUTH_URL } from "../utils/constants.js";

export class Authorizer {

    async loadAppProfile(id: string): Promise<AppProfile | undefined> {
        let profile: AppProfile | undefined = undefined;
        try {
            const response = await fetch(`${AUTH_URL}?key=${id}`, {
                method: "get",
                signal: AbortSignal.timeout(3000)
            });

            const user = response.ok ? await response.json() : undefined;
            if (user) {
                const time = Math.floor((user.simStartTime !== undefined ? new Date(user.simStartTime!).getTime() : Date.now()) / 1000);
                profile = {
                    startTime: time,
                    lookbackend: time,
                    lookbackstart: time - 2 * 24 * 60 * 60,
                    fExpiry: user.fExpiry as string,
                    oExpiries: user.oExpiries as string[],
                    stockCode: user.stockCode as string,
                    mode: user.mode as string,
                    appid: user.appid as string
                };
            }
        } catch (error) {
            throw error;
        }
        return profile;
    }
}