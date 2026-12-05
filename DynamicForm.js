import React from 'react';
import { useState, useMemo, useCallback } from 'react'

let config = {
  fields: [
    {
      name: "name",
      label: "name",
      type: "text"
    },
    {
      name: "email",
      label: "email",
      type: "email"
    },
    {
      name: "country",
      label: "country",
      type: "select",
      options: ["India", "USA"]
    },
    {
      name: "state",
      label: "state",
      type: "select",
      dependsOn: "country",
      options: {
        India: ["HP", "KA"],
        USA: ["California", "Texas"]
      }
    },
    {
      name: "city",
      label: "city",
      dependsOn: "state",
      type: "select",
      options: {
        HP: ["Palampur", "Shimla"],
        KA: ["Ooty", "BLR"],
        California: ["CA1", "CA2"],
        Texas: ["T1", "T2"]
      }
    },
    {
      name: "ctype",
      label: "Customer Type",
      type: "select",
      options: ["business", "individual"]

    },
    {
      name: "ccat",
      label: "Customer Category",
      type: "select",
      dependsOn: "ctype",
      options: {
        business: ["startup", "enterprise"],
        individual: ["regular", "premium"]
      }

    },
    { name: "gstNumber", label: "GST Number", type: "text", disabled: true },
    { name: "companyName", label: "Company Name", type: "text", hidden: true }
  ],
  rules: [
    {
      id: "rule1",
      condition: { field: "ctype", operator: "equals", value: "business" },
      actions: [{ target: "companyName", property: "hidden", value: false }]
    },
    {
      id: "rule2",
      condition: { field: "country", operator: "equals", value: "India" },
      actions: [{ target: "gstNumber", property: "disabled", value: false }]
    }

  ]
};

function buildDependencyGraph(data) {
  let map = {};
  data.forEach((item) => {
    if (item.dependsOn) {
      if (!map[item.dependsOn]) {
        map[item.dependsOn] = [];
      }
      map[item.dependsOn].push(item.name);
    }
  })
  return map;

}

//dfs 
function findAffectedFields(field, graph, ans = []) {
  //graph[field] is an array keep in mind 
  for (let child of graph[field] || []) {
    ans.push(child);
    findAffectedFields(child, graph, ans)
  }
  return ans;
}


function evaluateCondition(condition, formData) {
  if (condition.operator === "equals") {
    return formData[condition.field] === condition.value;
  }

  return false; //default 


}

function applyRules(fields, rules, formData) {
  //remember F R F 
  //copy → each rule → condition sach? → action → field dhundo → property badlo → return.
  const fieldsCopy = fields.map(f => ({ ...f }));
  rules.forEach(rule => {
    if (evaluateCondition(rule.condition, formData)) {
      rule.actions.forEach(action => {
        const target = fieldsCopy.find(f => f.name === action.target);
        target[action.property] = action.value;
      })
    }
  })
  return fieldsCopy;


}

const FormField = React.memo(function FormField({ item, value, parentValue, disabled, onFieldChange }) {
  if (item.type === "select") {
    let options = item.dependsOn ? item.options[parentValue] || [] : item.options;
    return (
      <div>
        <label> {item.label}</label>
        <select
          value={value || ""}
          onChange={(e) => onFieldChange(item.name, e.target.value)}
          disabled={disabled}
        >
          <option value="">Select</option>
          {options.map((option) => {
            return (
              <option
                key={option}>
                {option}
              </option>
            )
          })}
        </select>
      </div>

    )
  }

  if (item.type === "text" || item.type === "email") {
    return (
      <div>
        <label>{item.label}</label>
        <input
          value={value || ""}
          disabled={item.disabled}
          onChange={(e) => onFieldChange(item.name, e.target.value)}
        />
      </div>
    )
  }


})


function App() {
  const [formData, setFormData] = useState({});
  const graph = useMemo(() => buildDependencyGraph(config.fields), []);

  const handleChange = useCallback((fieldName, value) => {
    
    let affectedFields = findAffectedFields(fieldName, graph);
    setFormData((oldData) => {
      let udpatedData = { ...oldData }
      for (let item of affectedFields) {
        udpatedData[item] = "";
      }
      udpatedData[fieldName] = value;
      return udpatedData;
    })

  }, [graph]
  )

  const finalFields = applyRules(config.fields, config.rules, formData);

  return (
    <div >
      <form>
        {finalFields.map((item) => {
          return (
            item.hidden ? null : <FormField
              key={item.name}
              item={item}
              value={formData[item.name]}
              parentValue={formData[item.dependsOn]}
              onFieldChange={handleChange}
              disabled={item.disabled || item.dependsOn && !formData[item.dependsOn]}
            />

          )
        })}
        <button type="submit">Submit</button>
      </form>


    </div>
  )
}

export default App;
