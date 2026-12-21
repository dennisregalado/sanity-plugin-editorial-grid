import {type InputProps, isArrayOfObjectsInputProps} from 'sanity'

import {GridErrorBoundary} from './error-boundary'
import {EditorialGridInput} from './input'

/**
 * The plugin's `form.components.input`: the grid for arrays of objects with `options.editorialGrid`
 * (including named array types), the default input for everything else.
 */
export function FormInput(props: InputProps): React.JSX.Element {
  if (isArrayOfObjectsInputProps(props) && props.schemaType.options?.editorialGrid) {
    // If the grid ever throws, fall back to the Studio's default array input
    return (
      <GridErrorBoundary fallback={() => props.renderDefault(props)}>
        <EditorialGridInput {...props} />
      </GridErrorBoundary>
    )
  }
  return props.renderDefault(props)
}
