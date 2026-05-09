// src/controllers/saleController.js
const { Sale, SaleDetail, Product, User } = require('../models');
const sequelize = require('../config/database'); // 🚨 Requerido para las transacciones

exports.createSale = async (req, res) => {
  // 🚨 Iniciamos la transacción
  const t = await sequelize.transaction();

  try {
    const { items } = req.body;
    const userId = req.user.id;
    let totalSale = 0;

    // 1. Crear la venta principal (pasando la transacción)
    const sale = await Sale.create({ userId, total: 0 }, { transaction: t });

    // 2. Procesar cada producto
    for (let item of items) {
      // Bloqueamos la fila del producto temporalmente para evitar condiciones de carrera
      const product = await Product.findByPk(item.productId, { transaction: t, lock: t.LOCK.UPDATE });

      if (!product || product.stock < item.quantity) {
        // Si hay error, revertimos todo lo que haya pasado antes
        await t.rollback();
        return res.status(400).json({ error: `Stock insuficiente para ${product?.name || 'producto desconocido'}` });
      }

      const subtotal = product.price * item.quantity;
      totalSale += subtotal;

      // Crear el detalle
      await SaleDetail.create({
        saleId: sale.id,
        productId: product.id,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: subtotal
      }, { transaction: t });

      // Restar el stock
      product.stock -= item.quantity;
      await product.save({ transaction: t });
    }

    // Actualizar el total de la venta
    sale.total = totalSale;
    await sale.save({ transaction: t });

    // 🚨 Confirmamos la transacción (guardamos permanentemente en la BD)
    await t.commit();

    res.status(201).json({ message: 'Venta realizada con éxito', sale });
  } catch (error) {
    // Si algo falla a nivel de servidor/BD, revertimos todo
    await t.rollback();
    res.status(500).json({ error: 'Error al procesar la venta' });
  }
};

exports.getSalesHistory = async (req, res) => {
  try {
    const sales = await Sale.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'username'] },
        { model: SaleDetail, as: 'details', include: [{ model: Product, as: 'product', attributes: ['name', 'code'] }] }
      ],
      order: [['saleDate', 'DESC']]
    });
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener el historial' });
  }
};