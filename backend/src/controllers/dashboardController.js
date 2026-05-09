// src/controllers/dashboardController.js
const { Product, Sale } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

exports.getDashboardStats = async (req, res) => {
    try {
        // 1. Total de productos registrados
        const totalProducts = await Product.count();

        // 2. Productos con stock bajo (<= minStock)
        const lowStockProducts = await Product.count({
            where: { stock: { [Op.lte]: sequelize.col('minStock') } }
        });

        // 3. Productos totalmente agotados
        const outOfStockProducts = await Product.count({
            where: { stock: 0 }
        });

        // 4. Ingresos totales (Suma de todas las ventas)
        const totalRevenue = await Sale.sum('total') || 0;

        res.json({
            totalProducts,
            lowStockProducts,
            outOfStockProducts,
            totalRevenue
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener estadísticas del dashboard' });
    }
};