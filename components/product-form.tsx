"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useState } from "react";
import { useMarketplace } from "@/lib/store";
import { categories } from "@/lib/data";
import { Button } from "@/components/ui/button";
const productSchema = z.object({
  name: z.string().min(3),
  category: z.string().min(1),
  subcategory: z.string().optional(),
  maximumPrice: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.coerce.number().nonnegative().optional(),
  ),
  price: z.coerce.number().nonnegative(),
  moq: z.coerce.number().int().positive(),
  unit: z.string().min(1),
  image: z.url("Enter a valid image URL"),
  description: z.string().min(10),
  images: z.array(z.url()).max(8).optional(),
  specifications: z.record(z.string(), z.string()).optional(),
});
export function ProductForm({ id }: { id?: string }) {
  const { state, update, notify } = useMarketplace();
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [specs, setSpecs] = useState("");
  const existing = state.products.find((p) => p.id === id);
  const seller = state.sellers[0];
  const plan = state.plans.find((p) => p.id === seller.plan)!;
  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<
    z.input<typeof productSchema>,
    unknown,
    z.output<typeof productSchema>
  >({
    resolver: zodResolver(productSchema),
    defaultValues: existing
      ? { ...existing, subcategory: existing.subcategory || "" }
      : {
          category: seller.category,
          unit: "piece",
          image: "",
          name: "",
          description: "",
        },
  });
  return (
    <form
      className="ms-form ms-card"
      onSubmit={handleSubmit(async (v) => {
        if (
          !existing &&
          state.products.filter(
            (p) => p.sellerId === seller.id && p.status === "Active",
          ).length >= plan.listings
        )
          return notify("Your plan listing limit is reached.");
        const specifications = specs
          ? Object.fromEntries(
              specs
                .split("\n")
                .filter(Boolean)
                .map((line) => {
                  const [key, ...value] = line.split(":");
                  return [key.trim(), value.join(":").trim()];
                }),
            )
          : existing?.specifications || {};
        const p = {
          ...v,
          specifications,
          images: [
            v.image,
            ...(v.images || []).filter((image) => image !== v.image),
          ].slice(0, 8),
          id: id || crypto.randomUUID(),
          sellerId: seller.id,
          status: existing?.status || "Active",
        };
        const success = await update((s) => ({
          ...s,
          products: existing
            ? s.products.map((x) => (x.id === id ? p : x))
            : [...s.products, p],
        }));
        if (!success) return;
        notify(existing ? "Product updated." : "Product added.");
        router.push("/seller/products");
      })}
    >
      <label className="ms-field">
        Upload product images (up to 8)
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length > 8) return notify("Choose at most 8 images.");
            setUploading(true);
            try {
              const images = [];
              for (const file of files) {
                const body = new FormData();
                body.append("file", file);
                const result = await api("/files/public", {
                  method: "POST",
                  body,
                });
                images.push(result.url);
              }
              if (images.length) {
                setValue("image", images[0], { shouldValidate: true });
                setValue("images", images);
                notify(
                  "Product images uploaded. Save the product to publish them.",
                );
              }
            } catch (error) {
              notify((error as Error).message);
            } finally {
              setUploading(false);
            }
          }}
        />
      </label>
      <div className="ms-form-grid">
        {(["name", "price", "moq", "unit", "image"] as const).map((k) => (
          <label className="ms-field" key={k}>
            {
              {
                name: "Product name",
                price: "Price per unit (₹)",
                moq: "Minimum order quantity",
                unit: "Unit",
                image: "Product image URL",
              }[k]
            }
            <input
              type={k === "price" || k === "moq" ? "number" : "text"}
              {...register(k)}
            />
            {errors[k] && (
              <small className="ms-error">{errors[k]?.message}</small>
            )}
          </label>
        ))}
        <label className="ms-field">
          Category
          <select {...register("category")}>
            {state.categories.map((item) => {
              const c = item.name;
              return <option key={c}>{c}</option>;
            })}
          </select>
        </label>
      </div>
      <label className="ms-field">
        Subcategory
        <input {...register("subcategory")} />
      </label>
      <label className="ms-field">
        Maximum price per unit (optional)
        <input
          type="number"
          min={0}
          step="0.01"
          {...register("maximumPrice")}
        />
      </label>
      <label className="ms-field">
        Specifications (one Name: Value per line)
        <textarea
          value={specs}
          onChange={(e) => setSpecs(e.target.value)}
          placeholder="Material: Steel"
        />
      </label>
      <label className="ms-field">
        Description
        <textarea rows={4} {...register("description")} />
        {errors.description && (
          <small className="ms-error">{errors.description.message}</small>
        )}
      </label>
      <Button type="submit" disabled={uploading}>
        {existing ? "Save changes" : "Publish product"}
      </Button>
    </form>
  );
}
