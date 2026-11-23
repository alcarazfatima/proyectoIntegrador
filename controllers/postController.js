import { Post, Image, User, Follow, Comment, Rating, Tag, Collection, Message, Report } from '../models/sync.js';
import { Op } from 'sequelize';
import { alertaYVolver } from '../utils/alerta.js';

const tieneDenunciaPendiente = async (postId) => {
    const cantidad = await Report.count({
        where: {
            tipo: 'imagen',
            referencia_id: postId,
            estado: 'pendiente'
        }
    });

    return cantidad > 0;
};

export const getHome = async (req, res) => {
    try {
        let filtroPost = { status: 'active' };
        let condicionesImagen = null;
        let idSeguidos = [];
        let misColecciones = [];
        let postInteresadosIds = [];

        const currentFeed = req.query.feed || 'explorar';


        if (!req.session || !req.session.user) {
            condicionesImagen = { licencia: 'sinCopyright' };
        } else {
            const miId = req.session.user.id;

            const conexiones = await Follow.findAll({
                where: { followerId: miId },
                attributes: ['followingId']
            });

            idSeguidos = conexiones.map(c => c.followingId);

            if (currentFeed === 'siguiendo') {

                filtroPost.userId = { [Op.in]: idSeguidos };
            }
            misColecciones = await Collection.findAll({
                where: { userId: miId },
                attributes: ['id', 'nombre'],
                raw: true
            });

            const misIntereses = await Message.findAll({
                where: { emisorId: miId },
                attributes: ['postId'],
                raw: true
            });

            postInteresadosIds = misIntereses.map(m => m.postId).filter(id => id !== null);
        }

        const listaIncludes = [];

        // Traemos el modelo Image limpio, incluyendo sus Ratings para calcular el promedio en JS
        if (condicionesImagen) {
            listaIncludes.push({
                model: Image,
                where: condicionesImagen,
                required: true,
                include: [{ model: Rating, required: false }] // Trae los votos asociados
            });
        } else {
            listaIncludes.push({
                model: Image,
                required: false,
                include: [{ model: Rating, required: false }]
            });
        }

        if (User) {
            listaIncludes.push({
                model: User,
                attributes: ['id', 'username', 'firstName', 'lastName'],
                where: { activo: true },
                required: true
            });
        }

        listaIncludes.push({
            model: Comment,
            required: false,
            include: [{
                model: User,
                attributes: ['username'],
                required: false
            }]
        });

        listaIncludes.push({
            model: Tag,
            attributes: ['name'],
            through: { attributes: [] },
            required: false
        });

        const postsInstances = await Post.findAll({
            where: filtroPost,
            include: listaIncludes,
            order: [['createdAt', 'DESC']]
        });

        const posts = postsInstances.map(instancia => {
            const p = instancia.get({ plain: true });
        
            p.meInteresa = postInteresadosIds.includes(p.id);
        
            if (p.Images && p.Images.length > 0) {
                p.Images.forEach(img => {
        
                    if (img.Ratings && img.Ratings.length > 0) {
                        const suma = img.Ratings.reduce((acc, r) => acc + r.score, 0);
        
                        img.promedioVotos = Math.round(
                            suma / img.Ratings.length
                        );
        
                        img.cantidadVotos = img.Ratings.length;
                    } else {
                        img.promedioVotos = 0;
                        img.cantidadVotos = 0;
                    }
        
                    if (img.data) {
                        img.srcBase64 =
                            `data:image/${img.extension};base64,${img.data.toString('base64')}`;
                    }
                });
            }
        
            // Una publicación se considera destacada si al menos una
            // de sus imágenes tiene una buena valoración y una
            // cantidad considerable de votos.
            p.esDestacada = p.Images?.some(img =>
                img.promedioVotos >= 4 &&
                img.cantidadVotos >= 3
            ) || false;
        
            return p;
        });
        
        // Aplicamos la prioridad de valoraciones únicamente al feed Explorar.
        // El feed "Siguiendo" conserva su comportamiento actual.
        if (currentFeed === 'explorar') {
        
            const destacadas = posts.filter(post => post.esDestacada);
            const normales = posts.filter(post => !post.esDestacada);
        
            const postsBalanceados = [];
        
            let indiceDestacadas = 0;
            let indiceNormales = 0;
        
            // Patrón: 2 destacadas + 1 normal.
            // Así las publicaciones bien valoradas tienen preferencia,
            // pero no monopolizan el Home.
            while (
                indiceDestacadas < destacadas.length ||
                indiceNormales < normales.length
            ) {
        
                for (let i = 0; i < 2 && indiceDestacadas < destacadas.length; i++) {
                    postsBalanceados.push(destacadas[indiceDestacadas]);
                    indiceDestacadas++;
                }
        
                if (indiceNormales < normales.length) {
                    postsBalanceados.push(normales[indiceNormales]);
                    indiceNormales++;
                }
            }
        
            posts.splice(0, posts.length, ...postsBalanceados);
        }

        res.render('home', {
            posts: posts || [],
            user: req.session?.user || null,
            misSeguidos: idSeguidos,
            currentFeed: currentFeed,
            misColecciones
        });

    } catch (error) {
        console.error("Error en getHome:", error);
        res.status(500).send("Error en el servidor: " + error.message);
    }
};
export const getCrearPost = (req, res) => {
    res.render('newPost', { user: req.session?.user });
};

// Recibe las fotos y los textos, y los guarda en la base de datos
export const postCrearPost = async (req, res) => {
    try {
        if (!req.session || !req.session.user) {
            return alertaYVolver(res, req, 401, 'Tenes que estar logueado para crear una publicación');
        }
        const { title, description, licencia, tags } = req.body;
        const files = req.files; // Aca aloja Multer los archivos cargados

        if (!files || files.length === 0) {
            return alertaYVolver(res, req, 400, 'Tenes que subir al menos una imagen');
        }

        // registro del Posteo en la base de datos
        const nuevoPost = await Post.create({
            title,
            description,
            allowComments: true,
            status: 'active',
            userId: req.session.user.id
        });

        // PROCESAMOS LAS ETIQUETAS Y LAS GUARDAMOS EN LA RELACION
        if (tags && tags.trim() !== "") {
            // hace un arreglo de etiquetas, si hay mas de una
            const listaTags = tags.split(',')
                .map(t => t.trim().replace('#', '').toLowerCase())
                .filter(t => t.length > 0); //para no meter etiquetas vacias

            const tagsInstancias = [];

            for (const nombreTag of listaTags) {
                // findOrCreate busca si el tag ya existe 
                // si existe lo usa, si no, lo crea de cero
                const [tagInstancia] = await Tag.findOrCreate({
                    where: { name: nombreTag }
                });
                tagsInstancias.push(tagInstancia);
            }

            // para cargarlas en la tabla intermedia
            await nuevoPost.addTags(tagsInstancias);
        }

        // Recorremos todas las imágenes del array y las guardamos asociadas al post
        for (let i = 0; i < files.length; i++) {
            const file = files[i];

            // Obtenemos la extensión del archivo original (ej: jpg, png)
            const extension = file.originalname.split('.').pop();

            await Image.create({
                data: file.buffer,          // El binario guardado temporalmente en memoria
                extension: extension,
                isMain: i === 0,            // La primera foto se marca como principal
                licencia: licencia,         // 'conCopyright' o 'sinCopyright'
                postId: nuevoPost.id        // Clave foránea que bindea la foto al post
            });
        }

        // Al terminar, volvemos al Home para ver los cambios
        res.redirect('/home');

    } catch (error) {
        console.error('Error al crear la publicación:', error);
        res.status(500).send('Error interno del servidor: ' + error.message);
    }
};

export const getEditarPost = async (req, res) => {
    try {
        if (!req.session?.user) {
            return res.redirect('/auth/login');
        }

        const postId = Number(req.params.id);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.redirect('/home');
        }

        const post = await Post.findByPk(postId, {
            include: [
                { model: Image },
                { model: Tag }
            ]
        });

        if (!post || post.status !== 'active') {
            return res.redirect('/home');
        }

        if (post.userId !== req.session.user.id) {
            return res.status(403).send('No tenés permiso para editar esta publicación');
        }

        const denunciada = await tieneDenunciaPendiente(postId);

        if (denunciada) {
            return alertaYVolver(res,req,403,
                'Esta publicación fue denunciada y ya no puede ser modificada.'
            );
        }

        const etiquetas = post.Tags.map(tag => tag.name).join(', ');

        const imagenes = post.Images.map(img => ({
            id: img.id,
            extension: img.extension,
            licencia: img.licencia,
            srcBase64: `data:image/${img.extension};base64,${img.data.toString('base64')}`
        }));

        res.render('editPost', {
            user: req.session.user,
            post,
            etiquetas,
            imagenes
        });

    } catch (error) {
        console.error('Error al cargar la edición:', error);
        res.status(500).send('Error al cargar la publicación');
    }
};

export const postEditarPost = async (req, res) => {
    try {
        if (!req.session?.user) {
            return res.redirect('/auth/login');
        }

        const postId = Number(req.params.id);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.redirect('/home');
        }

        const post = await Post.findByPk(postId, {
            include: [{ model: Image }]
        });

        if (!post || post.status !== 'active') {
            return res.redirect('/home');
        }

        if (post.userId !== req.session.user.id) {
            return res.status(403).send('No tenés permiso para editar esta publicación');
        }

        const denunciada = await tieneDenunciaPendiente(postId);

        if (denunciada) {
            return alertaYVolver(
                res,
                req,
                403,
                'Esta publicación fue denunciada y ya no puede ser modificada.'
            );
        }

        const { title, description, tags, imagenesConservar } = req.body;

        if (!title?.trim()) {
            return res.status(400).send('El título es obligatorio');
        }

        const archivosNuevos = req.files || [];

        let idsConservar = imagenesConservar || [];

        if (!Array.isArray(idsConservar)) {
            idsConservar = [idsConservar];
        }

        idsConservar = idsConservar.map(Number);

        const imagenesActuales = post.Images;
        const imagenesAConservar = imagenesActuales.filter(
            img => idsConservar.includes(img.id)
        );

        if (imagenesAConservar.length + archivosNuevos.length === 0) {
            return res.status(400).send('La publicación debe conservar al menos una imagen');
        }

        if (imagenesAConservar.length + archivosNuevos.length > 5) {
            return res.status(400).send('La publicación no puede tener más de 5 imágenes');
        }

        post.title = title.trim();
        post.description = description?.trim() || null;
        await post.save();

        // Eliminamos lógicamente solamente las imágenes que el usuario quito.
        for (const imagen of imagenesActuales) {
            if (!idsConservar.includes(imagen.id)) {
                await imagen.destroy();
            }
        }

        // Agregamos las imágenes nuevas.
        for (const archivo of archivosNuevos) {
            const extension = archivo.originalname.split('.').pop().toLowerCase();

            await Image.create({
                data: archivo.buffer,
                extension,
                licencia: req.body.licencia || 'sinCopyright',
                isMain: false,
                postId: post.id
            });
        }

        // Actualizamos las etiquetas.
        const listaTags = tags
            ? tags.split(',')
                .map(t => t.trim().replace('#', '').toLowerCase())
                .filter(t => t.length > 0)
            : [];

        const tagsInstancias = [];

        for (const nombreTag of listaTags) {
            const [tag] = await Tag.findOrCreate({
                where: { name: nombreTag }
            });

            tagsInstancias.push(tag);
        }

        await post.setTags(tagsInstancias);

        // Garantizamos que haya una imagen principal.
        const imagenPrincipal = await Image.findOne({
            where: { postId: post.id, isMain: true }
        });

        if (!imagenPrincipal) {
            const primeraImagen = await Image.findOne({
                where: { postId: post.id },
                order: [['createdAt', 'ASC']]
            });

            if (primeraImagen) {
                primeraImagen.isMain = true;
                await primeraImagen.save();
            }
        }

        return res.redirect('/home');

    } catch (error) {
        console.error('Error al editar la publicación:', error);
        res.status(500).send('Error al guardar los cambios');
    }
};
