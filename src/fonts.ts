import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";

loadInter("normal", { weights: ["400", "500"], subsets: ["latin"] });
loadPlayfair("normal", { weights: ["500"], subsets: ["latin"], styles: ["normal", "italic"] });