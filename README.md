# Deadlock

## Guide data deployment

The map and objectives pages load their content from MongoDB. Before deploying
the application, run the guide import once from the repository root, with
MongoDB available:

```sh
node data/guideData.js import
```

By default, the importer connects to `mongodb://127.0.0.1:27017/deadlock`, the
database currently configured by the application in `src/app.js`. If using a
different database, configure both the application and importer to use it
(the importer accepts `MONGODB_URI`). The import creates any missing guide
records from `data/guides.json` without replacing existing records, so running
it again will preserve guide edits made by an administrator.
