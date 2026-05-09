// src/models/index.js
const User = require('./Users');
const Product = require('./Products');
const Sale = require('./Sales');
const SaleDetail = require('./SaleDetails');

// Relación: Un cajero (User) hace muchas Ventas (Sale)
User.hasMany(Sale, { foreignKey: 'userId', as: 'sales' });
Sale.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Relación: Una Venta tiene muchos Detalles (SaleDetail)
Sale.hasMany(SaleDetail, { foreignKey: 'saleId', as: 'details' });
SaleDetail.belongsTo(Sale, { foreignKey: 'saleId', as: 'sale' });

// Relación: Un Producto está en muchos Detalles de Venta
Product.hasMany(SaleDetail, { foreignKey: 'productId', as: 'saleDetails' });
SaleDetail.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

module.exports = { User, Product, Sale, SaleDetail };