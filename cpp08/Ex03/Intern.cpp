#include "Intern.hpp"
#include "ShrubberyCreationForm.hpp"
#include "RobotomyRequestForm.hpp"
#include "PresidentialPardonForm.hpp"
#include <iostream>

// Array statico di associazioni nome-funzione
const Intern::FormPair Intern::formPairs[] = {
    {"shrubbery creation", &ShrubberyCreationForm::create},
    {"robotomy request", &RobotomyRequestForm::create},
    {"presidential pardon", &PresidentialPardonForm::create}
};

Intern::Intern() {}

Intern::~Intern() {}

AForm* Intern::makeForm(const std::string& formName, const std::string& target) {
    for (size_t i = 0; i < sizeof(formPairs) / sizeof(FormPair); ++i) {
        if (formName == formPairs[i].name) {
            AForm* form = formPairs[i].creator(target);
            std::cout << "Intern creates " << form->getName() << std::endl;
            return form;
        }
    }
    std::cout << "Intern couldn't create form '" << formName << "' because it doesn't exist." << std::endl;
    return NULL;
}