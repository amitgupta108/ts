import { blackScholesImpliedVolatility, blackScholesDelta } from "@vollib/vollib";
import type { Quote, Scrip } from "../utils/types.js";
import type { EventService } from "./eventservice.js";

const exch = {
    CRUDEOIL: "mcx_fo",
    NIFTY: "nse_fo",
} as const;

export class GreeksCalculator {
    ir: number = 0.065;
    expiryTimestampCache = new Map();
    ultp: number = 0;
    eventer: EventService;
    underlying: string;

    constructor(eventer: EventService, ulSymbol: string) {
        this.eventer = eventer;
        this.underlying = ulSymbol;
        this.eventer.addEventListener('quote', (event: any) => {
            if (event.detail.symbol === this.underlying)
                this.ultp = event.detail.ltp;
        });
    }

    addIVNDelta(q: Quote): number {
        let delta: number = 0;
        if (q !== undefined && this.ultp !== 0) {
            const scrip: Scrip = this.eventer.getScrip(q.symbol);
            if (scrip == undefined)
                return 0;

            const flag = scrip.right === "CE" ? "c" : "p";
            const yearsToExpiry = (this.getExpiryInMs(scrip) - Date.now()) / 31536000000;
            if (yearsToExpiry < 0)
                throw new Error("invalid input");

            try {
                let iv = blackScholesImpliedVolatility(
                    q.ltp, this.ultp, Number(scrip?.strike), yearsToExpiry, this.ir, flag
                );
                delta = blackScholesDelta(
                    flag, this.ultp, Number(scrip?.strike), yearsToExpiry, this.ir, iv
                );

            } catch (error) {
                console.log("Error occurred while calculating IV and Delta: " + JSON.stringify(error));
                return flag === 'c' ? 1 : -1;
            }
        }
        return Math.round(delta * 10000) / 100;
    }

    getExpiryInMs(scrip: Scrip): number {
        let expiryTime = this.expiryTimestampCache.get(scrip.expiry);
        if (expiryTime === undefined) {
            const expiry = scrip.expiry;
            const [d, m, y] = [expiry.slice(0, 2), expiry.slice(2, 5), expiry.slice(5)];
            const e = `${d}-${m}-20${y}`;
            const stCode = scrip.stockCode! as keyof typeof exch;
            const t: string = exch[stCode] === "mcx_fo" ? ", 23:30" : ", 15:45";
            expiryTime = new Date(e.concat(t)).getTime();
            this.expiryTimestampCache.set(scrip.expiry, expiryTime);
        }
        return expiryTime;
    }
}