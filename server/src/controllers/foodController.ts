import {Request, Response} from 'express';
import {fetchFoodsByMenuId} from '../services/foodService';
import { parseId } from '../utils/parseId';

export async function getFoodsByMenuId(req: Request, res: Response) {
    const id = parseId(req.params.id);

    const foods = await fetchFoodsByMenuId(id);
    return res.status(200).json({
        success: true,
        data: foods
    });
    
}