"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_js_1 = require("../generated/prisma/client.js");
const prisma = new client_js_1.PrismaClient();
exports.prisma = prisma;
