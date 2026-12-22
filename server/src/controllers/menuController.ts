import {Request, Response} from 'express';
import {fetchMenusByDiningLocationId} from '../services/menuService';
import { parseId } from '../utils/parseId';

export async function getMenusByDiningLocationId(req: Request, res: Response) {
    const id = parseId(req.params.id);
    //No need to check if menus is null or undefined, because the service will return an empty array if no menus are found
    const menus = await fetchMenusByDiningLocationId(id);
    return res.status(200).json({
        success: true,
        data: menus
    });
}