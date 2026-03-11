// app.js - lógica de la pokédex
// Acá se hacen las llamadas a la PokéAPI y se muestran los resultados

const API_URL = "https://pokeapi.co/api/v2";
const LIMITE = 20; // cuántos pokémon cargar al inicio

// elementos del html
const inputBuscar = document.getElementById("inputBuscar");
const btnBuscar = document.getElementById("btnBuscar");
const btnTodos = document.getElementById("btnTodos");
const selectTipo = document.getElementById("selectTipo");
const listaPokemon = document.getElementById("listaPokemon");
const errorEl = document.getElementById("error");
const cargandoEl = document.getElementById("cargando");

// funciones para mostrar/ocultar cosas

function mostrarCargando() {
    cargandoEl.hidden = false;
    listaPokemon.innerHTML = "";
    ocultarError();
}

function ocultarCargando() {
    cargandoEl.hidden = true;
}

function mostrarError(mensaje) {
    errorEl.textContent = mensaje;
    errorEl.hidden = false;
}

function ocultarError() {
    errorEl.hidden = true;
}

// traer un pokémon por nombre o id
async function obtenerPokemon(nombreOId) {
    const respuesta = await fetch(`${API_URL}/pokemon/${nombreOId}`);

    if (!respuesta.ok) {
        throw new Error("Pokémon no encontrado");
    }

    const datos = await respuesta.json();
    return datos;
}

// traer una lista de pokémon (trae los nombres y después los detalles de cada uno)
async function obtenerListaPokemon(limite = LIMITE) {
    const respuesta = await fetch(`${API_URL}/pokemon?limit=${limite}`);

    if (!respuesta.ok) {
        throw new Error("Error al cargar la lista");
    }

    const datos = await respuesta.json();

    // traer detalles de cada pokémon en paralelo con Promise.all
    const detalles = await Promise.all(
        datos.results.map(function (p) {
            return obtenerPokemon(p.name);
        })
    );

    return detalles;
}

// traer los tipos que existen (para el select)
async function obtenerTipos() {
    const respuesta = await fetch(`${API_URL}/type`);

    if (!respuesta.ok) {
        throw new Error("Error al cargar tipos");
    }

    const datos = await respuesta.json();
    return datos.results;
}

// traer pokémon de un tipo específico (solo los de primera gen, id <= 151)
async function obtenerPokemonPorTipo(tipo) {
    const respuesta = await fetch(`${API_URL}/type/${tipo}`);

    if (!respuesta.ok) {
        throw new Error("Error al filtrar por tipo");
    }

    const datos = await respuesta.json();

    // filtrar solo los que son de primera generación
    const filtrados = datos.pokemon.filter(function (entry) {
        const partes = entry.pokemon.url.split("/").filter(Boolean);
        const id = parseInt(partes[partes.length - 1]);
        return id <= 151;
    });

    // traer los detalles
    const detalles = await Promise.all(
        filtrados.map(function (entry) {
            return obtenerPokemon(entry.pokemon.name);
        })
    );

    return detalles;
}

// --- renderizado ---

// arma el html de una tarjeta de pokémon
function crearTarjeta(pokemon) {
    // imagen (primero intenta la oficial, si no el sprite normal)
    var imagen = pokemon.sprites.other["official-artwork"].front_default
        || pokemon.sprites.front_default
        || "";

    // los tipos (fire, water, etc)
    var tiposHTML = pokemon.types.map(function (t) {
        return '<span class="tipo tipo-' + t.type.name + '">' + t.type.name + '</span>';
    }).join("");

    // número con ceros adelante
    var numero = "#" + String(pokemon.id).padStart(3, "0");

    return (
        '<div class="tarjeta">' +
            '<img src="' + imagen + '" alt="' + pokemon.name + '">' +
            '<p class="numero">' + numero + '</p>' +
            '<p class="nombre">' + pokemon.name + '</p>' +
            '<div class="tipos">' + tiposHTML + '</div>' +
        '</div>'
    );
}

// muestra la lista de pokémon en el html
function mostrarPokemon(lista) {
    ocultarCargando();
    ocultarError();

    if (lista.length === 0) {
        listaPokemon.innerHTML = '<p class="cargando">No se encontraron Pokémon.</p>';
        return;
    }

    var html = "";
    for (var i = 0; i < lista.length; i++) {
        html += crearTarjeta(lista[i]);
    }
    listaPokemon.innerHTML = html;
}

// --- acciones del usuario ---

// cuando el usuario busca un pokémon
async function buscar() {
    var texto = inputBuscar.value.trim().toLowerCase();

    if (!texto) {
        mostrarError("Escribe un nombre o número para buscar.");
        return;
    }

    mostrarCargando();

    try {
        var pokemon = await obtenerPokemon(texto);
        mostrarPokemon([pokemon]);
    } catch (err) {
        ocultarCargando();
        listaPokemon.innerHTML = "";
        mostrarError('No se encontró "' + texto + '". Revisa el nombre o número.');
    }
}

// cargar los primeros pokémon
async function cargarTodos() {
    mostrarCargando();

    try {
        var lista = await obtenerListaPokemon(LIMITE);
        mostrarPokemon(lista);
    } catch (err) {
        ocultarCargando();
        mostrarError("Error al cargar los Pokémon. Intenta de nuevo.");
    }
}

// filtrar por tipo cuando cambia el select
async function filtrarPorTipo() {
    var tipo = selectTipo.value;

    if (!tipo) {
        cargarTodos();
        return;
    }

    mostrarCargando();

    try {
        var lista = await obtenerPokemonPorTipo(tipo);
        mostrarPokemon(lista);
    } catch (err) {
        ocultarCargando();
        mostrarError("Error al filtrar por tipo. Intenta de nuevo.");
    }
}

// llenar el select con los tipos
async function cargarTipos() {
    try {
        var tipos = await obtenerTipos();
        for (var i = 0; i < tipos.length; i++) {
            var option = document.createElement("option");
            option.value = tipos[i].name;
            option.textContent = tipos[i].name.charAt(0).toUpperCase() + tipos[i].name.slice(1);
            selectTipo.appendChild(option);
        }
    } catch (err) {
        console.error("No se pudieron cargar los tipos:", err);
    }
}

// --- eventos ---

btnBuscar.addEventListener("click", buscar);

// que también funcione con enter
inputBuscar.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        buscar();
    }
});

// resetear y mostrar todos
btnTodos.addEventListener("click", function () {
    selectTipo.value = "";
    inputBuscar.value = "";
    cargarTodos();
});

selectTipo.addEventListener("change", filtrarPorTipo);

// al cargar la página se traen los tipos y los pokémon iniciales
cargarTipos();
cargarTodos();
