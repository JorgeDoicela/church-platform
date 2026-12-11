# Church Platform

Plataforma digital orientada a la gestión y operación de actividades de la iglesia. El repositorio se encuentra en fase de inicialización estructural y documental.

## Requisitos Previos

- Git >= 2.30
- El stack tecnológico, runtimes y dependencias de ejecución se definirán en fases posteriores.

## Inicio Rápido

```bash
git clone <url-del-repositorio>
cd church-platform
```

## Estructura del Repositorio

```text
church-platform/
├── .gitignore              # Exclusiones de control de versiones y secretos
├── README.md               # Guía de entrada del repositorio
└── docs/                   # Documentación técnica modular (Docs-as-Code)
    ├── 00-indice-general.md
    └── 01-arquitectura/
        └── 01-vision-general.md
```

## Documentación Técnica

La documentación del proyecto se mantiene bajo el estándar Docs-as-Code con taxonomía jerárquica numérica:

- [Documentación Técnica Completa](docs/00-indice-general.md)
- [Visión General de Arquitectura](docs/01-arquitectura/01-vision-general.md)

## Seguridad y Licencia

No se deben versionar archivos `.env`, llaves privadas ni credenciales en este repositorio. La licencia del proyecto se definirá antes de la primera publicación estable.
