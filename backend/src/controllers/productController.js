const { Product } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database'); // 🚨 Importación necesaria para las alertas

exports.getProducts = async (req, res) => {
  try {
    const products = await Product.findAll();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
};

exports.getLowStockAlerts = async (req, res) => {
  try {
    const alerts = await Product.findAll({
      where: { stock: { [Op.lte]: sequelize.col('minStock') } }
    });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener alertas' });
  }
};

exports.createProduct = async (req, res) => {
  try {
    // 🚨 Ahora recibimos precio y stock
    const { name, code, description, price, stock, minStock } = req.body;

    const existingProduct = await Product.findOne({ where: { code } });
    if (existingProduct) return res.status(400).json({ error: 'Ya existe un producto con ese código' });

    // 🚨 Eliminamos el userId, el producto pertenece a la botica
    const product = await Product.create({
      name, code, description, price, stock: stock || 0, minStock: minStock || 10
    });
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ error: 'Error al registrar el producto' });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await Product.update(req.body, { where: { id } });
    res.json({ message: 'Producto actualizado correctamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);

    if (!product) return res.status(404).json({ error: 'Producto no encontrado' });

    await product.destroy();
    res.json({ message: 'Producto eliminado del sistema' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
};