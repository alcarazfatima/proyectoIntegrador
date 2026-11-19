import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";
import bcrypt from "bcrypt";

export class User extends Model { }

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING, //255
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        username: {
            type: DataTypes.STRING,
            allowNull: true
        },
        birthDate: {
            type: DataTypes.DATEONLY,
        },
        avatar: {
            type: DataTypes.BLOB,
        },
        rol: {
            type: DataTypes.ENUM('usuario', 'validador'),
            defaultValue: 'usuario'
        },
        activo: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }
    },
    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'User', // nombre del modelo
        tableName: 'users', // nombre de la tabla
        createdAt: true,
        deletedAt: true,
        hooks: {
            beforeCreate: async (user) => {
                if (user.password) {
                    // encripta antes de guardar por primera vez
                    user.password = await bcrypt.hash(user.password, 10);
                }
            },
            beforeUpdate: async (user) => {
                if (user.changed('password')) {
                    // por si si el usuario decide cambiar su contraseña en el futuro
                    user.password = await bcrypt.hash(user.password, 10);
                }
            }
        }
    },
);