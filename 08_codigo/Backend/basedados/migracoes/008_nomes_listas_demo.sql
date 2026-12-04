UPDATE ia_demo_resultado
SET idr_lista = CASE idr_lista
    WHEN 'Lista Aurora' THEN 'Lista A'
    WHEN 'Lista Horizonte' THEN 'Lista B'
    WHEN 'Lista Raiz' THEN 'Lista C'
END
WHERE idr_lista IN ('Lista Aurora', 'Lista Horizonte', 'Lista Raiz');
