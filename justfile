[working-directory: 'data_pipeline']
test:
    uv run python -m unittest test_pipeline.py -v

[working-directory: 'data_pipeline']
refresh-small:
    uv run python main.py -n 100 --max-rank 7 --verbose

[working-directory: 'data_pipeline']
refresh:
    uv run python main.py -n 1000 --max-rank 7 --verbose

[working-directory: 'frontend']
build:
    pnpm build

[working-directory: 'frontend']
dev:
    pnpm dev

[working-directory: 'frontend']
test-site:
    node --test "src/**/*.test.ts"
