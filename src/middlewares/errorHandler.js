//Rammes når ingen af vores API-routes passer
export function notFound(req, res) {
    return res.status(404).json({ message: "Route not found" });
}

//Fanger alle fejl fra routes. Express kræver alle 4 parametre for at se den som en errorHandler
export function errorHandler(err, req, res, next) {
    console.log(err);
    const status = err.status || 500;
    //Ved serverfejl vises en generel besked, så interne detaljer ikke sendes til brugeren
    return res.status(status).json({
        message: status < 500 ? err.message : "Something went wrong on the server"
    });
}
