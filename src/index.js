// Importar as bibliotecas necessárias
import express from "express";
import dotenv from "dotenv";
import prisma from "./db.js"; // Importar nossa conexão com o banco

// Carregar variáveis de ambiente do arquivo .env
dotenv.config();

// Criar aplicação Express
const app = express();

// Middleware para processar JSON nas requisições
app.use(express.json());

//Healthcheck
app.get("/", (_req, res) => res.json({ ok: true, service: "API 3º Bimestre" }));

// ========== USUÁRIOS ==========
//CREATE: POST /usuarios
app.post("/usuarios", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const novoUsuario = await prisma.user.create({
      data: { name, email, password },
      include: { store: true }
    });

    res.status(201).json(novoUsuario);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }

    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

//READ: GET /usuarios
app.get("/usuarios", async (_req, res) => {
  try {
    const usuarios = await prisma.user.findMany({
      orderBy: { id: "asc" },
      include: { store: true }
    });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar usuários" });
  }
});

// GET /usuarios/:id
app.get("/usuarios/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const usuario = await prisma.user.findUnique({
      where: { id: Number(id) },
      include: { store: { include: { products: true } } }
    });
    
    if (!usuario) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    
    res.json(usuario);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar usuário" });
  }
});

// UPDATE: PUT /usuarios/:id
app.put("/usuarios/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;
    
    const usuarioAtualizado = await prisma.user.update({
      where: { id: Number(id) },
      data: { name, email, password },
      include: { store: true }
    });
    
    res.json(usuarioAtualizado);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    if (error.code === "P2002") {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }
    res.status(500).json({ error: "Erro ao atualizar usuário" });
  }
});

// DELETE: DELETE /usuarios/:id
app.delete("/usuarios/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.user.delete({
      where: { id: Number(id) }
    });
    
    res.status(204).send();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    res.status(500).json({ error: "Erro ao deletar usuário" });
  }
});

// ========== STORES (Relacionamento 1-1 com User) ==========
// POST /stores - body: { name, userId }
app.post('/stores', async (req, res) => {
  try {
    const { name, userId } = req.body;
    const store = await prisma.store.create({
      data: { name, userId: Number(userId) },
      include: { user: true, products: true }
    });
    res.status(201).json(store);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ error: "Usuário já possui uma loja" });
    }
    if (error.code === "P2003") {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    res.status(500).json({ error: "Erro ao criar loja" });
  }
});

// GET /stores
app.get('/stores', async (req, res) => {
  try {
    const stores = await prisma.store.findMany({
      include: { user: true, products: true },
      orderBy: { id: "asc" }
    });
    res.json(stores);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar lojas" });
  }
});

// GET /stores/:id
app.get('/stores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const store = await prisma.store.findUnique({
      where: { id: Number(id) },
      include: { user: true, products: true }
    });
    
    if (!store) {
      return res.status(404).json({ error: "Loja não encontrada" });
    }
    
    res.json(store);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar loja" });
  }
});

// PUT /stores/:id
app.put('/stores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    const storeAtualizada = await prisma.store.update({
      where: { id: Number(id) },
      data: { name },
      include: { user: true, products: true }
    });
    
    res.json(storeAtualizada);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Loja não encontrada" });
    }
    res.status(500).json({ error: "Erro ao atualizar loja" });
  }
});

// DELETE /stores/:id
app.delete('/stores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.store.delete({
      where: { id: Number(id) }
    });
    
    res.status(204).send();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Loja não encontrada" });
    }
    res.status(500).json({ error: "Erro ao deletar loja" });
  }
});

// ========== PRODUCTS (Relacionamento 1-N com Store) ==========
// POST /products - body: { name, price, storeId }
app.post('/products', async (req, res) => {
  try {
    const { name, price, storeId } = req.body;
    const product = await prisma.product.create({
      data: { name, price: Number(price), storeId: Number(storeId) },
      include: { store: { include: { user: true } } }
    });
    res.status(201).json(product);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(404).json({ error: "Loja não encontrada" });
    }
    res.status(500).json({ error: "Erro ao criar produto" });
  }
});
// GET /products -> inclui a loja e o dono da loja
app.get('/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: { store: { include: { user: true } } },
      orderBy: { id: "asc" }
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar produtos" });
  }
});

// GET /products/:id
app.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
      include: { store: { include: { user: true } } }
    });
    
    if (!product) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produto" });
  }
});

// PUT /products/:id
app.put('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, storeId } = req.body;
    
    const produtoAtualizado = await prisma.product.update({
      where: { id: Number(id) },
      data: { name, price: Number(price), storeId: Number(storeId) },
      include: { store: { include: { user: true } } }
    });
    
    res.json(produtoAtualizado);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Produto não encontrado" });
    }
    if (error.code === "P2003") {
      return res.status(404).json({ error: "Loja não encontrada" });
    }
    res.status(500).json({ error: "Erro ao atualizar produto" });
  }
});

// DELETE /products/:id
app.delete('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.product.delete({
      where: { id: Number(id) }
    });
    
    res.status(204).send();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Produto não encontrado" });
    }
    res.status(500).json({ error: "Erro ao deletar produto" });
  }
});

//ROTA DE TESTE
app.get("/status", (req, res) => {
  res.json({ message: "API Online" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
