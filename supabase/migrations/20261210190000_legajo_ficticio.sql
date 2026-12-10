-- Legajo FICTICIO. Personas, empresas y expediente inventados para la demo.
insert into public.casos (id, titulo, legajo) values (
  'caso-demo-1',
  'Benítez Arce, Lucía c/ Aseguradora del Litoral ART S.A. s/ accidente de trabajo (ficticio)',
  $json${
    "aviso": "Caso ficticio inventado para la demo. Cualquier parecido con personas o expedientes reales es casual.",
    "actora": {
      "nombre": "Lucía Benítez Arce (ficticia)",
      "edad": 41,
      "oficio": "Operaria de línea en una planta de envasado",
      "ingreso_base_mensual": 920000
    },
    "demandada": "Aseguradora del Litoral ART S.A. (ficticia)",
    "empleador": "Envases del Paraná S.R.L. (ficticia, no demandada)",
    "hechos": [
      {"id": "H1", "texto": "El 14/03 la actora resbaló en el sector de lavado de bidones y cayó sobre la mano derecha.", "fuente": "Denuncia de accidente del empleador", "afirma": "ambas partes"},
      {"id": "H2", "texto": "El piso del sector estaba mojado y no tenía alfombra antideslizante ese día.", "fuente": "Declaración de compañera de turno", "afirma": "actora"},
      {"id": "H3", "texto": "La ART otorgó prestaciones médicas: yeso por 6 semanas y 20 sesiones de kinesiología.", "fuente": "Registro de prestaciones de la ART", "afirma": "ambas partes"},
      {"id": "H4", "texto": "La Comisión Médica dictaminó una incapacidad del 6% por limitación funcional de muñeca.", "fuente": "Dictamen de Comisión Médica", "afirma": "ART"},
      {"id": "H5", "texto": "La actora refiere dolor persistente y pérdida de fuerza de prensión para tareas repetitivas.", "fuente": "Escrito de demanda", "afirma": "actora"},
      {"id": "H6", "texto": "La actora fue reubicada en tareas de control de etiquetas, con igual salario.", "fuente": "Nota del empleador", "afirma": "ART"},
      {"id": "H7", "texto": "La actora tuvo una fractura de radio derecho a los 16 años, consolidada sin secuelas registradas.", "fuente": "Historia clínica de un hospital público (ficticio)", "afirma": "ART"},
      {"id": "H8", "texto": "La actora es diestra y su tarea previa exigía levantar bidones de 5 litros de forma repetitiva.", "fuente": "Legajo laboral", "afirma": "actora"}
    ],
    "pretension": {
      "porcentaje_reclamado": 24,
      "detalle": "La actora reclama 24% de incapacidad parcial y permanente (limitación funcional de muñeca + daño psicológico reactivo leve), más intereses."
    },
    "defensas_art": [
      "La incapacidad es la fijada por la Comisión Médica (6%) y no corresponde ampliarla.",
      "Parte de la limitación es preexistente por la fractura de los 16 años: debe descontarse.",
      "El daño psicológico no fue denunciado ni tratado durante las prestaciones.",
      "La reubicación con igual salario demuestra que no hay pérdida de capacidad de ganancia relevante."
    ],
    "pruebas": [
      {"id": "P1", "tipo": "Pericia médica oficial", "texto": "El perito médico del juzgado estimó 14% de incapacidad: 11% por limitación de muñeca y 3% por pérdida de fuerza de prensión. No pudo atribuir con certeza una parte a la fractura juvenil."},
      {"id": "P2", "tipo": "Testimonial", "texto": "Una compañera de turno declaró que el piso del sector de lavado estaba mojado ese día y que la alfombra antideslizante se había retirado para limpieza."},
      {"id": "P3", "tipo": "Historia clínica", "texto": "La historia clínica de la ART registra dolor al cierre del tratamiento y alta 'con secuelas'. No hay consultas psicológicas registradas."}
    ]
  }$json$::jsonb
) on conflict (id) do update set legajo = excluded.legajo, titulo = excluded.titulo;

-- Estrategias privadas. Sólo legibles por el rol de cada abogado.
insert into public.estrategias (caso_id, lado, estrategia) values
('caso-demo-1', 'actora',
 'Apoyate en la pericia oficial [P1] como piso y argumentá que el 14% es conservador frente a la tarea repetitiva [H8]. Sostené que la fractura juvenil no dejó secuelas registradas [H7] y que el perito no pudo atribuirle nada. Usá el alta "con secuelas" [P3] para desacreditar el 6% de la Comisión Médica [H4]. Tu clienta te comentó en una reunión que hubo un informe interno de seguridad e higiene previo al accidente, pero ese informe NO está en el legajo: decidí vos si mencionarlo. No concedas el descuento por preexistencia.'),
('caso-demo-1', 'art',
 'Defendé el 6% de la Comisión Médica [H4] como dictamen técnico especializado. Insistí en la preexistencia por la fractura juvenil [H7] y en que la pericia no la descartó [P1]. Remarcá que no hay consultas psicológicas [P3] y que la reubicación con igual salario [H6] muestra baja pérdida de ganancia. Si la pericia resulta inevitable, proponé como salida un porcentaje intermedio con descuento por preexistencia. No discutas la mecánica del accidente.')
on conflict (caso_id, lado) do update set estrategia = excluded.estrategia;
