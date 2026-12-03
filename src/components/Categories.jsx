import { useState } from "react";
import "./Categories.css";

function Categories() {
  const [activeCategory, setActiveCategory] = useState("Race Car");

  const categories = ["All","Race Car", "Animation", "Nothing Ahead"];

  return (
    <div className="categories">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => setActiveCategory(category)}
          className={
            activeCategory === category ? "category active" : "category"
          }
        >
          {category}
        </button>
      ))}
    </div>
  );
}

export default Categories;