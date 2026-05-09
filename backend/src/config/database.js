//conexion a base de datos

//importamos sequelize
const { Sequelize } = require('sequelize');

//crear conexion a mysql
const sequelize = new Sequelize('nova_salud_db', 'root', '', {
    host: '127.0.0.1',
    dialect: 'mysql',
    port: 3306
});

//probar conexion
sequelize.authenticate()
    .then(() => console.log('Conexión exitosa'))
    .catch(err => console.error('Fallo de conexión:', err));

sequelize.sync({ alter: true })
    .then(() => {
        console.log('Base de datos sincronizada');
    })
    .catch((error) => {
        console.error('Error al sincronizar la base de datos', error);
    });

module.exports = sequelize;