import { pageFromDatabase } from "../../lib/products.js";

export const onRequestGet = (context) => pageFromDatabase(context);
