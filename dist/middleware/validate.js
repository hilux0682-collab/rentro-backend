"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateRequest = void 0;
const zod_1 = require("zod");
const apiResponse_js_1 = require("../utils/apiResponse.js");
const validateRequest = (schema) => {
    return async (req, res, next) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const formattedErrors = error.errors.map((e) => ({
                    field: e.path.join('.'),
                    message: e.message,
                }));
                return (0, apiResponse_js_1.sendError)(res, 'Validation Error', 400, formattedErrors);
            }
            return (0, apiResponse_js_1.sendError)(res, 'Invalid Request Data', 400);
        }
    };
};
exports.validateRequest = validateRequest;
