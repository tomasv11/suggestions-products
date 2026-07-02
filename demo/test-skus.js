// 30 demo-ready SKUs for the frontend widgets, spread across 14 departments
// so mixed carts produce visibly different suggestions.
// Verified against mx-products on 2026-07-02: every objectID exists, has
// stock in the default store, and the live FBT model returns scored
// recommendations for it.
export const TEST_SKUS = [
  // Frutas y verduras
  { objectID: '10629', name: 'Plátano Chiapas Selecto', category: 'Plátano, Papaya y Tropicales' },
  { objectID: '10670', name: 'Aguacate Hass', category: 'Aguacate, Jitomate y Básicos' },
  { objectID: '10679', name: 'Cebolla Blanca', category: 'Chiles, Cebollas y Ajo' },
  // Carnes frías
  { objectID: '11184', name: 'Pechuga de Pavo San Rafael Balance Rebanadas Delgadas 250g', category: 'Pechuga de Pavo' },
  { objectID: '14940', name: 'Jamón de Pavo Zwan Virginia Premium 250g', category: 'Jamón de Pavo' },
  { objectID: '11082', name: 'Salchicha de Pavo San Rafael 500g', category: 'Salchicha de Pavo' },
  // Lácteos y huevo
  { objectID: '18763', name: 'Queso Oaxaca Artesanal Jüsto 400g', category: 'Queso Fresco' },
  { objectID: '14943', name: 'Huevo Blanco San Juan 30 pzs', category: 'Blanco y Rojo' },
  { objectID: '11027', name: 'Queso Manchego Nochebuena Rebanado 400g', category: 'Manchego y Gouda' },
  // Carnes y pollo
  { objectID: '26523', name: 'Milanesa de Pollo Bachoco', category: 'Pechugas y Milanesas' },
  // Tortillería y pan
  { objectID: '14156', name: 'Tortillas de Maíz paquete 450g', category: 'Maíz' },
  { objectID: '27120', name: 'Pan Bimbo Blanco 620g', category: 'Pan de Caja' },
  { objectID: '11226', name: 'Tortillas de Harina Tortillinas Tía Rosa Ligeras 306g', category: 'Harina' },
  // Bebidas
  { objectID: '11718', name: 'Refresco Coca Cola Original 6x355ml', category: 'Refrescos de Cola' },
  { objectID: '11717', name: 'Agua Mineral Peñafiel sabor Naranjada 600ml', category: 'Agua Mineral Saborizada' },
  { objectID: '24973', name: 'Bebida Rehidratante Gatorlyte sabor Naranja 591ml', category: 'Sueros Rehidratantes' },
  // Cervezas
  { objectID: '13937', name: 'Cerveza Artesanal Jabalí Bock 330ml', category: 'Cerveza Artesanal' },
  { objectID: '20472', name: 'Cerveza Heineken Clara 473ml', category: 'Cerveza Nacional' },
  // Despensa
  { objectID: '12020', name: 'Atún Tuny Hierbas Finas 75g', category: 'Atún' },
  { objectID: '16695', name: 'Aceitunas Serpis Manzanilla sin Hueso 740g', category: 'Aceitunas' },
  { objectID: '27945', name: "Cereal Reese's Puffs 326g", category: 'Varios' },
  // Botanas y dulces
  { objectID: '31473', name: 'Churritos Branchos Queso Cheddar 80g', category: 'Botanas Saludables' },
  { objectID: '17309', name: 'Chispas de Chocolate Semiamargo 52% Cacao Jüsto Granel 250g', category: 'Harinas y Repostería' },
  { objectID: '26437', name: 'Quinoa Inflada Cubierta con Chocolate sin Azúcar Jüsto Granel 100g', category: 'Dulce' },
  // Platillos preparados y congelados
  { objectID: '28787', name: 'Croquetas de Atún Dolores con Papa 300g', category: 'Platillos Principales' },
  { objectID: '28846', name: 'Croquetas Alchef Jamón Serrano 980g', category: 'Entradas' },
  // Limpieza y hogar
  { objectID: '24742', name: 'Suavizante de Telas Ensueño Naturaleza Argán Mandarina y Jazmín 850ml', category: 'Suavizantes' },
  { objectID: '26845', name: 'Trapeador Reynera Microfibra Lavanda 1 pz', category: 'Jarciería' },
  // Cuidado personal
  { objectID: '24821', name: 'Tallador y Masajeador Corporal T.Taio Green 1 pz', category: 'Jabón de Tocador y Corporal' },
  { objectID: '26764', name: 'Acondicionador Pantene Pro-V Colágeno Nutre 510ml', category: 'Acondicionador' },
];

// Sample carts for the demo — each mixes departments so the combined
// suggestions differ visibly from the single-product widget.
export const SAMPLE_CARTS = [
  { name: 'Taquiza', objectIDs: ['14156', '10679', '10670', '26523'] },
  { name: 'Desayuno', objectIDs: ['14943', '27120', '14940', '11027'] },
  { name: 'Fiesta', objectIDs: ['20472', '13937', '31473', '11718'] },
  { name: 'Limpieza del hogar', objectIDs: ['24742', '26845'] },
  { name: 'Botiquín y cuidado', objectIDs: ['26764', '24821', '24973'] },
];
