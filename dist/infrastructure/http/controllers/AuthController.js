import { RegisterUserUseCase } from '../../../application/use-cases/RegisterUserUseCase.js';
import { InMemoryUserRepository } from '../../repositories/InMemoryUserRepository.js';
import { getAdminAuth } from '../../config/firebaseAdmin.js';
const userRepository = new InMemoryUserRepository();
const registerUseCase = new RegisterUserUseCase(userRepository);
export class AuthController {
    static async register(req, res) {
        try {
            const user = await registerUseCase.execute(req.body);
            res.status(201).json({ success: true, data: user });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Error desconocido';
            res.status(400).json({ success: false, message });
        }
    }
    static async getProfile(req, res) {
        try {
            const rawId = req.params.id;
            const id = Array.isArray(rawId) ? rawId[0] : rawId;
            const user = await userRepository.findById(id);
            if (!user) {
                res.status(404).json({ success: false, message: 'Usuario no encontrado' });
                return;
            }
            res.json({ success: true, data: user });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Error desconocido';
            res.status(500).json({ success: false, message });
        }
    }
    static async deleteUser(req, res) {
        try {
            const { uid, email } = req.body;
            const paramUid = req.params.uid;
            const targetUid = uid || paramUid;
            const targetEmail = (email || '').trim().toLowerCase();
            if (!targetUid && !targetEmail) {
                res.status(400).json({ success: false, message: 'Se requiere UID o email del usuario' });
                return;
            }
            // Safety check: Prevent deleting CEO
            if (targetEmail === 'gianm2405@gmail.com') {
                res.status(403).json({ success: false, message: 'No se puede eliminar la cuenta del CEO / Propietario' });
                return;
            }
            const adminAuth = await getAdminAuth();
            if (!adminAuth) {
                res.status(200).json({
                    success: false,
                    warning: 'Firebase Admin no configurado con credenciales de Service Account en backend',
                    message: 'El usuario fue eliminado de Firestore y revocado, pero Firebase Admin requiere credenciales para borrar la cuenta de Auth directamente en el servidor.',
                });
                return;
            }
            const results = {
                deletedByUid: false,
                deletedByEmail: false,
                deletedUid: null,
            };
            if (targetUid) {
                try {
                    await adminAuth.deleteUser(targetUid);
                    results.deletedByUid = true;
                    results.deletedUid = targetUid;
                }
                catch (e) {
                    if (e.code === 'auth/user-not-found') {
                        results.deletedByUid = true;
                    }
                    else {
                        console.warn(`Error al eliminar usuario por UID ${targetUid} en Firebase Admin:`, e.message);
                    }
                }
            }
            if (targetEmail) {
                try {
                    const userRecord = await adminAuth.getUserByEmail(targetEmail);
                    if (userRecord && userRecord.uid) {
                        await adminAuth.deleteUser(userRecord.uid);
                        results.deletedByEmail = true;
                        results.deletedUid = userRecord.uid;
                    }
                }
                catch (e) {
                    if (e.code === 'auth/user-not-found') {
                        results.deletedByEmail = true;
                    }
                    else {
                        console.warn(`Error al eliminar usuario por email ${targetEmail} en Firebase Admin:`, e.message);
                    }
                }
            }
            res.json({
                success: true,
                message: 'Usuario eliminado exitosamente de Firebase Authentication',
                results,
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Error desconocido';
            console.error('Error en AuthController.deleteUser:', error);
            res.status(500).json({ success: false, message });
        }
    }
}
//# sourceMappingURL=AuthController.js.map