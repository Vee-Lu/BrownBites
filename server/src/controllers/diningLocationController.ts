import {Request, Response} from 'express';
import { fetchAllDiningLocations, fetchDiningLocationById } from '../services/diningLocationService';
import { AppError } from '../utils/AppError';
import { parseId } from '../utils/parseId';

export async function getDiningLocations(req: Request, res: Response) {
    const diningLocations = await fetchAllDiningLocations();

    return res.status(200).json({
        success: true,
        data: diningLocations
    });
}

export async function getDiningLocationById(req: Request, res: Response) {
    const id = parseId(req.params.id);

    const diningLocation = await fetchDiningLocationById(id);

    //Return a 404 error if dining location is not found 
    if (!diningLocation) {
        throw new AppError(404, 'Not Found. No dining location exists');
    }

    //Return a success status if found
    return res.status(200).json({
        success: true,
        data: diningLocation
    });
}