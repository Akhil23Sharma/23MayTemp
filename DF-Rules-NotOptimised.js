import React from 'react';
import { useState } from 'react'

let config = {
  fields: [
    {
      name: "Employee Type",
      label: "Employee Type",
      type: "select",
      options: ["intern", "permanent"]
    },
    {
      name: "Leave Type",
      label: "Leave Type",
      type: "select",
      dependsOn: "Employee Type",
      options: {
        intern: ["casual", "unpaid"],
        permanent: ["sick", "casual", "unpaid"]
      }
    },
    {
      name: "Days",
      label: "Days",
      type: "select",
      options: ["1", "2", "3+"]
    },
    {
      name: "Doctor Note",
      label: "Doctor Note",
      type: "text",
      hidden: true
    },
    {
      name: "Manager Approval",
      label: "Manager Approval",
      type: "text",
      disabled: true
    },

  ],
  rules: [
    {
      id: "rule1",
      condition:
      {
        all: [
          { field: "Leave Type", operator: "equals", value: "sick" },
          { field: "Days", operator: "equals", value: "3+" }
        ]
      },
      actions: [{ targetField: "Doctor Note", property: "hidden", value: false }]

    },
    {
      id: "rule2",
      condition : {
        any : [
          {field: "Leave Type", operator: "equals", value: "unpaid"},
          {field: "Days", operator: 'equals', value: "3+"}
        ]
      },
      actions : [{
        targetField: "Manager Approval", property: "disabled" , value: false
      }]
    }
  ]
}

function FormField({ item, value, parentValue, onFieldChange }) {

  if (item.type === "text") {
    return (
      <div>
        <label>{item.label}</label>
        <input
          value={value || ""}
          onChange={(e) => { onFieldChange(item.name, e.target.value) }}
          disabled={item.disabled}
        />
      </div>
    )
  }

  if (item.type === "select") {
    let options = item.dependsOn ? item.options[parentValue] || [] : item.options;
    return (
      <div>
        <label>{item.label}</label>
        <select
          value={value || ""}
          onChange={(e) => { onFieldChange(item.name, e.target.value) }}
          disabled={item.disabled}
        >
          <option value=""> Select </option>
          {options.map((option) => {
            return (
              <option
                key={option}
                value={option}
              >
                {option}
              </option>
            )
          })}

        </select>
      </div>
    )
  }

}

function buildDependencyGraph(data) {
  let graph = {};
  for (let item of data) {
    if (item.dependsOn) {
      if (!graph[item.dependsOn]) {
        graph[item.dependsOn] = []
      }
      graph[item.dependsOn].push(item.name);
    }
  }
  return graph;
}

//DFS over dependency graph

function findAffectedFields(field, graph, ans = []) {
  //dont do for item in field but 
  for (let child of graph[field] || []) {
    ans.push(child)
    findAffectedFields(child, graph, ans)
  }

  return ans;

}

function evaluateCondition(condition, formData) {
   //group
   if(condition.all){
     return condition.all.every(c => evaluateCondition(c, formData));
   }
   if(condition.any){
    return condition.any.some(c => evaluateCondition(c,formData));
   }

   //single chaeck
   if(condition.operator === "equals"){
    return formData[condition.field] === condition.value;
   }
   return false;
}

function applyRules(fields, rules, formData) {
  const fieldsCopy = fields.map(f => ({ ...f }));
  rules.forEach(rule => {
    if (evaluateCondition(rule.condition, formData)) {
      rule.actions.forEach(action => {
        const target = fieldsCopy.find(f => f.name === action.targetField);
        target[action.property] = action.value;
      })
    }
  })

  return fieldsCopy;

}

const g1 = buildDependencyGraph(config.fields); //one time only use memo as well 


function App() {
  const [formData, setFormData] = useState({})

  const handleChange = (fieldName, value) => {

    //update data in one batch 
    setFormData((oldData) => {
      let updatedData = { ...oldData };
      let affectedFields = findAffectedFields(fieldName, g1);
      for (let item of affectedFields) {
        updatedData[item] = "";
      }
      updatedData[fieldName] = value;
      return updatedData;
    })



  }

  const newFields = applyRules(config.fields, config.rules, formData);
  return (
    <div >
      <form>
        {newFields.map((item) => {
          return (
            !item.hidden && <FormField
              key={item.name}
              item={item}
              value={formData[item.name]}
              parentValue={formData[item.dependsOn]}
              onFieldChange={handleChange}
            />
          )
        })}
      </form>


    </div>
  )
}

export default App;
