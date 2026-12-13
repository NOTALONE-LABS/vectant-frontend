import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductPage } from "@/features/earn/product-page";

export const metadata: Metadata = { title: "Earn" };

/** The product id is only known at request time, so it is read inside Suspense. */
export default function Page({ params }: PageProps<"/[locale]/earn/[productId]">) {
  return <Suspense>{params.then(({ productId }) => <ProductPage productId={productId} />)}</Suspense>;
}
