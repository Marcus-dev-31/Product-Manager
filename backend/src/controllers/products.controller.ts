import { Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
  createProductSchema,
  updateProductSchema,
  CreateProductInput,
  UpdateProductInput,
} from "../schemas/products.schema.js";
import { AuthRequest } from "../middleware/auth.middleware.js";
import { ZodError } from "zod";

const withHistoryCount = <T extends { _count: { priceHistories: number } }>(
  product: T,
) => {
  const { _count, ...rest } = product;
  return { ...rest, historyCount: _count.priceHistories };
};

export async function getProducts(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const products = await prisma.product.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { priceHistories: true } } },
    });
    res.json(products.map(withHistoryCount));
  } catch {
    res.status(500).json({ error: "Error del servidor" });
  }
}

export async function createProduct(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const data: CreateProductInput = createProductSchema.parse(req.body);

    const existing = await prisma.product.findFirst({
      where: {
        businessId: req.user!.businessId,
        name: { equals: data.name, mode: "insensitive" },
      },
      select: { id: true },
    });

    if (existing) {
      // 409 Conflict: el pedido es válido, pero choca con algo que ya existe.
      res.status(409).json({ error: "Este producto ya existe" });
      return;
    }

    const product = await prisma.product.create({
      data: {
        ...data,
        businessId: req.user!.businessId,
      },
    });
    res.status(201).json(product);
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.issues[0].message });
      return;
    }
    res.status(500).json({ error: "Error del servidor" });
  }
}

export async function updateProduct(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const data: UpdateProductInput = updateProductSchema.parse(req.body);

    const product = await prisma.product.findFirst({
      where: {
        id: req.params.id as string,
        businessId: req.user!.businessId,
      },
    });

    if (!product) {
      res.status(404).json({ error: "Producto no encontrado" });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Si el precio cambió, guardamos el precio anterior en el historial
      if (data.price !== undefined && data.price !== product.price) {
        await tx.priceHistory.create({
          data: {
            price: product.price,
            productId: product.id,
          },
        });
      }

      return tx.product.update({
        where: { id: req.params.id as string },
        data,
        include: { _count: { select: { priceHistories: true } } },
      });
    });

    res.json(withHistoryCount(updated));
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.issues[0].message });
      return;
    }
    res.status(500).json({ error: "Error del servidor" });
  }
}

export async function deleteProduct(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  try {
    const product = await prisma.product.findFirst({
      where: {
        id: req.params.id as string,
        businessId: req.user!.businessId,
      },
    });

    if (!product) {
      res.status(404).json({ error: "Producto no encontrado" });
      return;
    }

    await prisma.product.delete({
      where: { id: req.params.id as string },
    });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Error del servidor" });
  }
}

export async function getProductHistory(
  req: AuthRequest,
  res: Response,
): Promise<void> {
  const product = await prisma.product.findFirst({
    where: {
      id: req.params.id as string,
      businessId: req.user!.businessId,
    },
  });

  if (!product) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }

  const history = await prisma.priceHistory.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: "asc" },
  });

  res.json(history);
}