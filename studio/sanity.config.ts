import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {formOnlyTypes, schemaTypes, singletonTypes} from './schemaTypes'
import {structure} from './structure'

export default defineConfig({
  name: 'default',
  title: 'DELUS',

  projectId: '485esptu',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
    // Singletons and Support requests can't be created from the "new document" menu
    templates: (templates) =>
      templates.filter(({schemaType}) => !singletonTypes.has(schemaType) && !formOnlyTypes.has(schemaType)),
  },

  document: {
    // Singletons can't be duplicated or deleted
    // Support requests can be deleted, not duplicated (a copy's ID would have no dot)
    actions: (actions, {schemaType}) =>
      singletonTypes.has(schemaType)
        ? actions.filter(({action}) => action && ['publish', 'discardChanges', 'restore'].includes(action))
        : formOnlyTypes.has(schemaType)
          ? actions.filter(({action}) => action && ['delete', 'restore'].includes(action))
          : actions,
  },
})
