import multer from 'multer';
import { ZodError } from 'zod';
export class HttpError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
/** Validates input with a zod schema; throws a 400 with the first readable message. */
export function validate(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success)
        throw result.error;
    return result.data;
}
export function idParam(value) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0)
        throw new HttpError(400, 'Invalid id');
    return id;
}
export const errorHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
        res.status(err.status).json({ message: err.message });
        return;
    }
    if (err instanceof ZodError) {
        const issue = err.issues[0];
        const field = issue?.path.join('.');
        res.status(400).json({ message: field ? `${field}: ${issue.message}` : issue?.message ?? 'Invalid input' });
        return;
    }
    if (err instanceof multer.MulterError) {
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller'
            : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'You can upload up to 10 images'
                : err.message;
        res.status(400).json({ message });
        return;
    }
    console.error(err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
};
