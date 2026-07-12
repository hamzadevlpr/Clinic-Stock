import * as yup from 'yup';

export const medicineSchema = yup.object().shape({
  name: yup.string().trim().required('Medicine name is required'),
  category: yup.string().trim().default('General'),
  unit: yup.string().required('Unit type is required'),
  current_quantity: yup.number()
    .typeError('Stock must be a number')
    .integer('Stock must be an integer')
    .min(0, 'Stock cannot be negative')
    .required('Stock is required'),
  threshold_level: yup.number()
    .typeError('Threshold must be a number')
    .integer('Threshold must be an integer')
    .min(0, 'Threshold cannot be negative')
    .required('Threshold is required'),
});
