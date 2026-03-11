#!/bin/bash
# Скрипт за лесен достъп до таблици

echo "Отваряне на SQLite с база hrsys.db..."
echo ""
echo "Полезни команди:"
echo "  .tables                    - всички таблици"
echo "  SELECT * FROM users;       - всички потребители"
echo "  SELECT * FROM employees LIMIT 10; - първите 10 служители"
echo "  .schema users              - структура на таблица"
echo "  .exit                      - изход"
echo ""
echo "-------------------------------------------"
echo ""

sqlite3 -column -header hrsys.db
