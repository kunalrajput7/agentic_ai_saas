// here we create a singleton instace of the Convex HTTP Client

import {ConvexHttpClient} from "convex/browser"

export const getConvexClient = () => {
    return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
} 